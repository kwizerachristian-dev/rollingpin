import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import { recordSystemCheckpoint } from "@/lib/rollback.functions";
import type { AuditLogEntry, SiteCheckpoint, SiteDocument } from "@/lib/site-config";

function resolvePublicEnv() {
  const url =
    process.env["SUPABASE_URL"] ||
    (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ||
    "";
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ||
    (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined) ||
    "";
  return { url, key };
}

function publicClient(url: string, key: string) {
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

type SupabaseAuthContext = {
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

export const getPublicSiteConfig = createServerFn({ method: "GET" }).handler(async () => {
  const { url, key } = resolvePublicEnv();
  if (!url || !key) {
    return {
      configured: false,
      dbConnected: false,
      publishedDoc: null as SiteDocument | null,
      publishedAt: null as string | null,
    };
  }

  try {
    const client = publicClient(url, key);
    const { data, error } = await client
      .from("site_documents" as never)
      .select("published_json, published_at")
      .eq("key", "main")
      .maybeSingle();

    if (error) {
      return {
        configured: true,
        dbConnected: false,
        publishedDoc: null as SiteDocument | null,
        publishedAt: null as string | null,
      };
    }

    const row = data as { published_json?: SiteDocument; published_at?: string | null } | null;
    return {
      configured: true,
      dbConnected: true,
      publishedDoc: row?.published_json ?? null,
      publishedAt: row?.published_at ?? null,
    };
  } catch {
    return {
      configured: true,
      dbConnected: false,
      publishedDoc: null as SiteDocument | null,
      publishedAt: null as string | null,
    };
  }
});

export const getAdminSiteState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    try {
      const [docRes, cpRes, auditRes] = await Promise.all([
        context.supabase
          .from("site_documents" as never)
          .select("draft_json, published_json, updated_at, published_at")
          .eq("key", "main")
          .maybeSingle(),
        context.supabase
          .from("site_checkpoints" as never)
          .select("id, target_page, target_section, description, actor_name, actor_type, previous_state, next_state, created_at")
          .order("created_at", { ascending: false })
          .limit(35),
        context.supabase
          .from("ai_audit_logs" as never)
          .select("id, actor_role, action, target_page, target_section, summary, confirmed, created_at")
          .order("created_at", { ascending: false })
          .limit(60),
      ]);

      if (docRes.error) {
        return {
          tablesReady: false as const,
          draftJson: null as SiteDocument | null,
          publishedJson: null as SiteDocument | null,
          updatedAt: null as string | null,
          publishedAt: null as string | null,
          checkpoints: [] as SiteCheckpoint[],
          auditLogs: [] as AuditLogEntry[],
        };
      }

      const docRow = docRes.data as {
        draft_json?: SiteDocument;
        published_json?: SiteDocument;
        updated_at?: string | null;
        published_at?: string | null;
      } | null;

      const cpRows = (Array.isArray(cpRes.data) ? cpRes.data : []) as Array<{
        id: string;
        target_page: string;
        target_section: string | null;
        description: string;
        actor_name: string;
        actor_type: "admin" | "ai_agent";
        previous_state: SiteDocument;
        next_state: SiteDocument;
        created_at: string;
      }>;

      const auditRows = (Array.isArray(auditRes.data) ? auditRes.data : []) as Array<{
        id: string;
        actor_role: string;
        action: string;
        target_page: string | null;
        summary: string;
        confirmed: boolean;
        created_at: string;
      }>;

      return {
        tablesReady: true as const,
        draftJson: docRow?.draft_json ?? null,
        publishedJson: docRow?.published_json ?? null,
        updatedAt: docRow?.updated_at ?? null,
        publishedAt: docRow?.published_at ?? null,
        checkpoints: cpRows.map((c) => ({
          id: c.id,
          timestamp: c.created_at,
          actor: c.actor_name,
          actorType: c.actor_type,
          targetPage: c.target_page,
          targetSection: c.target_section ?? undefined,
          description: c.description,
          previousState: c.previous_state,
          nextState: c.next_state,
        })),
        auditLogs: auditRows.map((a) => ({
          id: a.id,
          timestamp: a.created_at,
          actor: a.actor_role,
          actorRole: a.actor_role.toLowerCase().includes("ai") ? "ai_agent" : "admin",
          action: a.action,
          targetPage: a.target_page ?? "all",
          summary: a.summary,
          confirmed: a.confirmed,
        })),
      };
    } catch {
      return {
        tablesReady: false as const,
        draftJson: null as SiteDocument | null,
        publishedJson: null as SiteDocument | null,
        updatedAt: null as string | null,
        publishedAt: null as string | null,
        checkpoints: [] as SiteCheckpoint[],
        auditLogs: [] as AuditLogEntry[],
      };
    }
  });

const saveSitePayloadSchema = z.object({
  draftJson: z.unknown(),
  publishedJson: z.unknown(),
  publishedAt: z.string().nullable().optional(),
  checkpoint: z
    .object({
      targetPage: z.string().max(80),
      targetSection: z.string().max(120).optional(),
      description: z.string().max(300),
      actorName: z.string().max(120),
      actorType: z.enum(["admin", "ai_agent"]),
      previousState: z.unknown(),
      nextState: z.unknown(),
    })
    .optional(),
});

export const saveAdminSiteConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(saveSitePayloadSchema)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    try {
      const now = new Date().toISOString();
      const { error: docError } = await context.supabase
        .from("site_documents" as never)
        .upsert(
          {
            key: "main",
            draft_json: data.draftJson as Json,
            published_json: data.publishedJson as Json,
            updated_by: context.userId,
            updated_at: now,
            ...(data.publishedAt ? { published_at: data.publishedAt } : {}),
          } as never,
          { onConflict: "key" },
        );

      if (docError) {
        return { synced: false as const, reason: docError.message };
      }

      if (data.checkpoint) {
        await context.supabase.from("site_checkpoints" as never).insert({
          target_page: data.checkpoint.targetPage,
          target_section: data.checkpoint.targetSection ?? null,
          description: data.checkpoint.description,
          actor_name: data.checkpoint.actorName,
          actor_type: data.checkpoint.actorType,
          previous_state: data.checkpoint.previousState as Json,
          next_state: data.checkpoint.nextState as Json,
        } as never);

        await recordSystemCheckpoint(context.supabase, {
          actorId: context.userId,
          actorEmail: data.checkpoint.actorName,
          actorType: data.checkpoint.actorType,
          module:
            data.checkpoint.targetPage === "all" && data.checkpoint.description.toLowerCase().includes("staff")
              ? "settings"
              : "site_cms",
          action: data.checkpoint.description.toLowerCase().includes("publish") ? "publish" : "update",
          targetTable: "site_documents",
          targetId: data.checkpoint.targetPage,
          summary: data.checkpoint.description,
          previousData: data.checkpoint.previousState,
          nextData: data.checkpoint.nextState,
        });
      }

      // Also keep normalized blog_posts & promotions tables in sync when present
      const doc = data.draftJson as Partial<SiteDocument> | null;
      if (doc?.blogPosts?.length) {
        await context.supabase.from("blog_posts" as never).upsert(
          doc.blogPosts.map((p) => ({
            slug: p.slug,
            title: p.title,
            excerpt: p.excerpt,
            body: p.body,
            category: p.category,
            cover_key: p.coverUrl || p.coverKey || null,
            author_name: p.author || "Chef Eric",
            status: p.status === "published" ? "published" : "draft",
            published_at: p.publishedAt || now,
            updated_at: now,
          })) as never,
          { onConflict: "slug" },
        );
      }
      if (doc?.promotions?.length) {
        await context.supabase.from("promotions" as never).upsert(
          doc.promotions.map((pr) => ({
            slug: (pr.code || pr.id || pr.title)
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .slice(0, 80),
            title: pr.title,
            subtitle: pr.subtitle || pr.bannerText || pr.title,
            code: pr.code || null,
            discount_percent: Math.max(0, Math.min(90, Number(pr.discountPercent) || 0)),
            badge: pr.badge || null,
            placement: pr.placement || "homepage",
            active: Boolean(pr.active),
          })) as never,
          { onConflict: "slug" },
        );
      }

      return { synced: true as const };
    } catch (err) {
      return {
        synced: false as const,
        reason: err instanceof Error ? err.message : "Could not reach Supabase.",
      };
    }
  });

export const recordAdminAuditLog = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      actorRole: z.string().max(80),
      action: z.string().max(120),
      targetPage: z.string().max(80).optional(),
      targetSection: z.string().max(120).optional(),
      summary: z.string().max(500),
      confirmed: z.boolean().default(true),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    try {
      const { error } = await context.supabase.from("ai_audit_logs" as never).insert({
        actor_id: context.userId,
        actor_role: data.actorRole,
        action: data.action,
        target_page: data.targetPage ?? null,
        target_section: data.targetSection ?? null,
        summary: data.summary,
        confirmed: data.confirmed,
      } as never);
      return { synced: !error };
    } catch {
      return { synced: false };
    }
  });

const HEALTH_TABLES = [
  "products",
  "menu_items",
  "categories",
  "banners",
  "media_assets",
  "orders",
  "order_items",
  "contact_enquiries",
  "profiles",
  "user_roles",
  "site_documents",
  "site_checkpoints",
  "blog_posts",
  "promotions",
  "deliveries",
  "ai_audit_logs",
  "ai_provider_configs",
  "system_change_history",
] as const;

export const checkSupabaseHealth = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { url } = resolvePublicEnv();
    const tableStatuses = await Promise.all(
      HEALTH_TABLES.map(async (table) => {
        try {
          const { count, error } = await context.supabase
            .from(table as never)
            .select("*", { count: "exact", head: true });
          if (error) {
            const msg = error.message.toLowerCase();
            return {
              table,
              status: msg.includes("does not exist") || msg.includes("schema cache")
                ? ("missing_table" as const)
                : ("error" as const),
              count: 0,
              detail: error.message,
            };
          }
          return { table, status: "ok" as const, count: count ?? 0, detail: "Connected" };
        } catch (err) {
          return {
            table,
            status: "error" as const,
            count: 0,
            detail: err instanceof Error ? err.message : "Unreachable",
          };
        }
      }),
    );

    return {
      supabaseUrl: url || "Not configured",
      isLovableProxy: url.includes(".lovable.cloud"),
      tables: tableStatuses,
    };
  });
