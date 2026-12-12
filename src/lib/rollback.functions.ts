import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";

export type SupabaseAuthContext = {
  supabase: import("@supabase/supabase-js").SupabaseClient<Database>;
  userId: string;
};

async function assertAdmin(context: SupabaseAuthContext) {
  const { data: isAdmin, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || !isAdmin) {
    throw new Error("Forbidden: Administrator role is required.");
  }
}

export interface SystemCheckpointInput {
  actorId?: string | null;
  actorEmail?: string;
  actorType?: "admin" | "ai_agent" | "system";
  module:
    | "products"
    | "menu_items"
    | "categories"
    | "banners"
    | "promotions"
    | "orders"
    | "enquiries"
    | "media_assets"
    | "site_cms"
    | "settings"
    | "copilot";
  action: "create" | "update" | "delete" | "publish" | "rollback";
  targetTable: string;
  targetId?: string | null | undefined;
  summary: string;
  previousData?: unknown;
  nextData?: unknown;
}

export interface SystemCheckpointRecord {
  id: string;
  source: "system_history" | "site_checkpoint";
  actor_email: string;
  actor_type: "admin" | "ai_agent" | "system";
  module: string;
  action: string;
  target_table: string;
  target_id: string | null;
  summary: string;
  previous_data: Json | null;
  next_data: Json | null;
  rolled_back_at: string | null;
  rolled_back_by: string | null;
  created_at: string;
}

export async function recordSystemCheckpoint(
  supabase: import("@supabase/supabase-js").SupabaseClient<Database>,
  entry: SystemCheckpointInput,
): Promise<void> {
  try {
    await supabase.from("system_change_history" as never).insert({
      actor_id: entry.actorId ?? null,
      actor_email: entry.actorEmail || "administrator",
      actor_type: entry.actorType ?? "admin",
      module: entry.module,
      action: entry.action,
      target_table: entry.targetTable,
      target_id: entry.targetId ?? null,
      summary: entry.summary,
      previous_data: (entry.previousData ?? null) as Json,
      next_data: (entry.nextData ?? null) as Json,
    } as never);
  } catch {
    // Never block primary admin actions if migration 0006 has not run yet
  }
}

export const listSystemChangeHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SystemCheckpointRecord[]> => {
    await assertAdmin(context);

    const [sysRes, siteRes] = await Promise.all([
      context.supabase
        .from("system_change_history" as never)
        .select("id, actor_email, actor_type, module, action, target_table, target_id, summary, previous_data, next_data, rolled_back_at, rolled_back_by, created_at")
        .order("created_at", { ascending: false })
        .limit(80),
      context.supabase
        .from("site_checkpoints" as never)
        .select("id, target_page, target_section, description, actor_name, actor_type, previous_state, next_state, created_at")
        .order("created_at", { ascending: false })
        .limit(40),
    ]);

    const sysRows: SystemCheckpointRecord[] = Array.isArray(sysRes.data)
      ? (sysRes.data as Array<Record<string, unknown>>).map((r) => ({
          id: String(r["id"] ?? ""),
          source: "system_history",
          actor_email: String(r["actor_email"] ?? "administrator"),
          actor_type:
            r["actor_type"] === "ai_agent" || r["actor_type"] === "system" ? r["actor_type"] : "admin",
          module: String(r["module"] ?? "settings"),
          action: String(r["action"] ?? "update"),
          target_table: String(r["target_table"] ?? ""),
          target_id: typeof r["target_id"] === "string" ? r["target_id"] : null,
          summary: String(r["summary"] ?? "System update"),
          previous_data: (r["previous_data"] ?? null) as Json | null,
          next_data: (r["next_data"] ?? null) as Json | null,
          rolled_back_at: typeof r["rolled_back_at"] === "string" ? r["rolled_back_at"] : null,
          rolled_back_by: typeof r["rolled_back_by"] === "string" ? r["rolled_back_by"] : null,
          created_at: String(r["created_at"] ?? new Date().toISOString()),
        }))
      : [];

    // Avoid duplicating CMS checkpoints if already mirrored in system_change_history within 2 seconds
    const sysTimestamps = new Set(sysRows.filter((s) => s.target_table === "site_documents").map((s) => s.summary));

    const siteRows: SystemCheckpointRecord[] = Array.isArray(siteRes.data)
      ? (siteRes.data as Array<Record<string, unknown>>)
          .filter((r) => !sysTimestamps.has(String(r["description"] ?? "")))
          .map((r) => ({
            id: String(r["id"] ?? ""),
            source: "site_checkpoint",
            actor_email: String(r["actor_name"] ?? "administrator"),
            actor_type: r["actor_type"] === "ai_agent" ? "ai_agent" : "admin",
            module: "site_cms",
            action: "update",
            target_table: "site_documents",
            target_id: typeof r["target_page"] === "string" ? r["target_page"] : "main",
            summary: String(r["description"] ?? "Visual CMS edit"),
            previous_data: (r["previous_state"] ?? null) as Json | null,
            next_data: (r["next_state"] ?? null) as Json | null,
            rolled_back_at: null,
            rolled_back_by: null,
            created_at: String(r["created_at"] ?? new Date().toISOString()),
          }))
      : [];

    return [...sysRows, ...siteRows].sort(
      (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
    );
  });

const ALLOWED_TABLES = new Set([
  "products",
  "menu_items",
  "categories",
  "banners",
  "promotions",
  "orders",
  "contact_enquiries",
  "media_assets",
  "site_documents",
]);

function stripReadonlyRowFields(row: Record<string, unknown>): Record<string, unknown> {
  const clone = { ...row };
  delete clone["created_at"];
  delete clone["order_items"];
  return clone;
}

export const rollbackSystemChange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      changeId: z.string().min(1).max(120),
      source: z.enum(["system_history", "site_checkpoint"]),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const userRes = await context.supabase.auth.getUser();
    const actorEmail = userRes.data.user?.email || "administrator";
    const now = new Date().toISOString();

    if (data.source === "site_checkpoint") {
      const { data: cp, error: cpErr } = await context.supabase
        .from("site_checkpoints" as never)
        .select("id, target_page, description, previous_state, next_state")
        .eq("id", data.changeId)
        .maybeSingle();
      if (cpErr || !cp) throw new Error("CMS checkpoint was not found.");
      const row = cp as {
        id: string;
        target_page: string;
        description: string;
        previous_state: unknown;
        next_state: unknown;
      };
      const { error: upErr } = await context.supabase
        .from("site_documents" as never)
        .upsert(
          {
            key: "main",
            draft_json: row.previous_state as Json,
            published_json: row.previous_state as Json,
            updated_by: context.userId,
            updated_at: now,
            published_at: now,
          } as never,
          { onConflict: "key" },
        );
      if (upErr) throw new Error(upErr.message || "Could not restore CMS document.");

      await recordSystemCheckpoint(context.supabase, {
        actorId: context.userId,
        actorEmail,
        actorType: "admin",
        module: "site_cms",
        action: "rollback",
        targetTable: "site_documents",
        targetId: row.target_page,
        summary: `Rolled back CMS: ${row.description}`,
        previousData: row.next_state,
        nextData: row.previous_state,
      });

      return {
        ok: true as const,
        summary: `Rolled back "${row.description}"`,
        restoredSiteDocument: (row.previous_state ?? null) as Json | null,
      };
    }

    const { data: entry, error: fetchErr } = await context.supabase
      .from("system_change_history" as never)
      .select("*")
      .eq("id", data.changeId)
      .maybeSingle();

    if (fetchErr || !entry) {
      throw new Error("Change checkpoint could not be found.");
    }

    const rec = entry as {
      id: string;
      module: string;
      action: string;
      target_table: string;
      target_id: string | null;
      summary: string;
      previous_data: unknown;
      next_data: unknown;
    };

    if (!ALLOWED_TABLES.has(rec.target_table)) {
      throw new Error(`Rollback for table "${rec.target_table}" is not supported.`);
    }

    let restoredSiteDocument: Json | null = null;

    if (rec.target_table === "site_documents") {
      if (!rec.previous_data) throw new Error("No previous CMS snapshot recorded for this entry.");
      const { error: docErr } = await context.supabase
        .from("site_documents" as never)
        .upsert(
          {
            key: "main",
            draft_json: rec.previous_data as Json,
            published_json: rec.previous_data as Json,
            updated_by: context.userId,
            updated_at: now,
            published_at: now,
          } as never,
          { onConflict: "key" },
        );
      if (docErr) throw new Error(docErr.message || "Could not roll back CMS configuration.");
      restoredSiteDocument = rec.previous_data as Json;
    } else if (rec.action === "create") {
      if (!rec.target_id) throw new Error("Missing created record ID to roll back.");
      const { error: delErr } = await context.supabase
        .from(rec.target_table as never)
        .delete()
        .eq("id", rec.target_id);
      if (delErr && rec.target_table === "products") {
        await context.supabase
          .from("products")
          .update({ available: false } as never)
          .eq("id", rec.target_id);
      } else if (delErr) {
        throw new Error(delErr.message || "Could not remove created record.");
      }
    } else if (rec.action === "delete") {
      if (!rec.previous_data || typeof rec.previous_data !== "object") {
        throw new Error("No pre-deletion snapshot was saved for this record.");
      }
      const prevRow = { ...(rec.previous_data as Record<string, unknown>) };
      delete prevRow["order_items"];
      const { error: insErr } = await context.supabase
        .from(rec.target_table as never)
        .upsert(prevRow as never);
      if (insErr) throw new Error(insErr.message || "Could not restore deleted record.");
    } else {
      // update / publish / rollback
      if (!rec.previous_data || typeof rec.previous_data !== "object") {
        throw new Error("No previous record state available for rollback.");
      }
      const prevRow = stripReadonlyRowFields(rec.previous_data as Record<string, unknown>);
      delete prevRow["id"];
      if (rec.target_id) {
        const { error: updErr } = await context.supabase
          .from(rec.target_table as never)
          .update(prevRow as never)
          .eq("id", rec.target_id);
        if (updErr) throw new Error(updErr.message || "Could not restore previous record values.");
      }
    }

    await context.supabase
      .from("system_change_history" as never)
      .update({ rolled_back_at: now, rolled_back_by: actorEmail } as never)
      .eq("id", rec.id);

    await recordSystemCheckpoint(context.supabase, {
      actorId: context.userId,
      actorEmail,
      actorType: "admin",
      module: (rec.module as SystemCheckpointInput["module"]) || "settings",
      action: "rollback",
      targetTable: rec.target_table,
      targetId: rec.target_id,
      summary: `Rolled back: ${rec.summary}`,
      previousData: rec.next_data,
      nextData: rec.previous_data,
    });

    return {
      ok: true as const,
      summary: `Rolled back "${rec.summary}"`,
      restoredSiteDocument,
    };
  });
