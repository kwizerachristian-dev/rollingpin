import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type AiProviderId = "openrouter" | "openai" | "anthropic" | "gemini";

export interface MaskedAiProviderConfig {
  provider: AiProviderId;
  hasKey: boolean;
  maskedKey: string;
  model: string;
  temperature: number;
  systemPersona: string;
  autoSyncCatalog: boolean;
  active: boolean;
  updatedAt: string | null;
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

function maskSecret(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 10) return "••••••••";
  return `${trimmed.slice(0, 6)}••••••${trimmed.slice(-4)}`;
}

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

function stripMarkdownClutter(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

export const getAdminAiProviderConfigs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const envOpenRouterConfigured = Boolean(process.env["OPENROUTER_API_KEY"]);
    try {
      const { data, error } = await context.supabase
        .from("ai_provider_configs" as never)
        .select("provider, api_key, model, temperature, system_persona, auto_sync_catalog, active, updated_at");

      if (error || !Array.isArray(data)) {
        return {
          vaultReady: false,
          envOpenRouterConfigured,
          configs: [] as MaskedAiProviderConfig[],
        };
      }

      const rows = data as Array<{
        provider: AiProviderId;
        api_key: string;
        model: string;
        temperature: number;
        system_persona: string;
        auto_sync_catalog: boolean;
        active: boolean;
        updated_at: string;
      }>;

      return {
        vaultReady: true,
        envOpenRouterConfigured,
        configs: rows.map((row) => ({
          provider: row.provider,
          hasKey: Boolean(row.api_key?.trim()),
          maskedKey: maskSecret(row.api_key ?? ""),
          model: row.model,
          temperature: Number(row.temperature ?? 0.4),
          systemPersona: row.system_persona ?? "",
          autoSyncCatalog: Boolean(row.auto_sync_catalog),
          active: Boolean(row.active),
          updatedAt: row.updated_at ?? null,
        })),
      };
    } catch {
      return {
        vaultReady: false,
        envOpenRouterConfigured,
        configs: [] as MaskedAiProviderConfig[],
      };
    }
  });

const saveAiConfigSchema = z.object({
  provider: z.enum(["openrouter", "openai", "anthropic", "gemini"]),
  apiKey: z.string().trim().max(300).optional(),
  model: z.string().trim().min(2).max(120),
  temperature: z.number().min(0).max(1.5).default(0.4),
  systemPersona: z.string().trim().max(3000),
  autoSyncCatalog: z.boolean().default(true),
  active: z.boolean().default(true),
});

export const saveAdminAiProviderConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(saveAiConfigSchema)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    let existingKey = "";
    try {
      const prev = await context.supabase
        .from("ai_provider_configs" as never)
        .select("api_key")
        .eq("provider", data.provider)
        .maybeSingle();
      existingKey = ((prev.data as { api_key?: string } | null)?.api_key ?? "").trim();
    } catch {
      // Ignore read miss
    }

    const nextKey = data.apiKey && data.apiKey.trim() ? data.apiKey.trim() : existingKey;
    const { error } = await context.supabase
      .from("ai_provider_configs" as never)
      .upsert(
        {
          provider: data.provider,
          api_key: nextKey,
          model: data.model,
          temperature: data.temperature,
          system_persona: data.systemPersona,
          auto_sync_catalog: data.autoSyncCatalog,
          active: data.active,
          updated_by: context.userId,
          updated_at: new Date().toISOString(),
        } as never,
        { onConflict: "provider" },
      );

    if (error) {
      throw new Error(error.message || "Could not save AI provider configuration.");
    }
    return { ok: true as const, maskedKey: maskSecret(nextKey) };
  });

export const testAdminAiConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      prompt: z.string().trim().min(2).max(600),
      overrideKey: z.string().trim().max(300).optional(),
      model: z.string().trim().max(120).optional(),
      temperature: z.number().min(0).max(1.5).optional(),
      systemPersona: z.string().trim().max(3000).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    let storedKey = "";
    let storedModel = "openai/gpt-4o-mini";
    let storedPersona =
      "You are Winnie – Your Sales Assistant for The Rolling Pin Bakery in Kigali, Rwanda (785 KK 785 St, At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic; WhatsApp +250783354419).";
    let storedTemp = 0.4;

    try {
      const res = await context.supabase
        .from("ai_provider_configs" as never)
        .select("api_key, model, temperature, system_persona")
        .eq("provider", "openrouter")
        .maybeSingle();
      const row = res.data as {
        api_key?: string;
        model?: string;
        temperature?: number;
        system_persona?: string;
      } | null;
      if (row) {
        storedKey = row.api_key ?? "";
        if (row.model) storedModel = row.model;
        if (row.system_persona) storedPersona = row.system_persona;
        if (typeof row.temperature === "number") storedTemp = Number(row.temperature);
      }
    } catch {
      // Fall back to env key
    }

    const apiKey =
      data.overrideKey?.trim() || storedKey.trim() || process.env["OPENROUTER_API_KEY"] || "";
    if (!apiKey) {
      throw new Error("No OpenRouter API key found. Enter an OpenRouter key above or set OPENROUTER_API_KEY.");
    }

    const model = data.model?.trim() || storedModel;
    const temperature = data.temperature ?? storedTemp;
    const persona = data.systemPersona?.trim() || storedPersona;

    const start = Date.now();
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://therollingpin.rw",
        "X-Title": "The Rolling Pin Bakery Atelier",
      },
      body: JSON.stringify({
        model,
        temperature,
        max_tokens: 240,
        messages: [
          { role: "system", content: persona },
          { role: "user", content: data.prompt },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`OpenRouter returned HTTP ${response.status}: ${errText.slice(0, 180)}`);
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      model?: string;
    };
    const reply = stripMarkdownClutter(json.choices?.[0]?.message?.content ?? "Connected successfully.");
    return {
      ok: true as const,
      model: json.model ?? model,
      latencyMs: Date.now() - start,
      reply,
    };
  });

const historyMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().max(2500),
});

const publicChatSchema = z.object({
  message: z.string().trim().min(1).max(1200),
  history: z.array(historyMessageSchema).max(12).optional().default([]),
  locale: z.enum(["en", "fr", "rw"]).default("en"),
  currency: z.enum(["RWF", "USD"]).default("RWF"),
  pathname: z.string().max(120).default("/"),
  authToken: z.string().max(4000).optional(),
});

export const chatWithAiConcierge = createServerFn({ method: "POST" })
  .validator(publicChatSchema)
  .handler(async ({ data }) => {
    const { url, key } = resolvePublicEnv();
    const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"] || "";

    let runtimeApiKey = process.env["OPENROUTER_API_KEY"] || "";
    let runtimeModel = process.env["OPENROUTER_MODEL"] || "openai/gpt-4o-mini";
    let runtimeTemp = 0.25;
    let runtimePersona = "";

    // Load saved OpenRouter API key, selected model, temperature & persona server-side when possible
    if (url && (serviceRoleKey || (key && data.authToken))) {
      try {
        const authKey = serviceRoleKey || key;
        const vaultClient = createClient<Database>(url, authKey, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          ...(serviceRoleKey
            ? {}
            : {
                global: {
                  headers: { Authorization: `Bearer ${data.authToken}` },
                },
              }),
        });
        const { data: cfg } = await vaultClient
          .from("ai_provider_configs" as never)
          .select("api_key, model, temperature, system_persona, active")
          .eq("provider", "openrouter")
          .maybeSingle();
        const row = cfg as {
          api_key?: string;
          model?: string;
          temperature?: number;
          system_persona?: string;
          active?: boolean;
        } | null;
        if (row) {
          if (row.api_key?.trim() && row.active !== false) {
            runtimeApiKey = row.api_key.trim();
          }
          if (row.model?.trim()) {
            runtimeModel = row.model.trim();
          }
          if (typeof row.temperature === "number") {
            runtimeTemp = Number(row.temperature);
          }
          if (row.system_persona?.trim()) {
            runtimePersona = row.system_persona.trim();
          }
        }
      } catch {
        // Proceed with env configuration cleanly
      }
    }

    let catalogSummary = "";
    let productSlugs: string[] = [];
    if (url && key) {
      try {
        const client = createClient<Database>(url, key, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
        });
        const [{ data: prods }, { data: menuRows }] = await Promise.all([
          client
            .from("products")
            .select("slug, name, category, price_rwf, description")
            .eq("available", true)
            .order("sort_order")
            .limit(40),
          client
            .from("menu_items")
            .select("name, category, price_rwf, description")
            .eq("available", true)
            .order("sort_order")
            .limit(25),
        ]);
        const parts: string[] = [];
        if (prods && prods.length > 0) {
          parts.push(
            `PRODUCTS: ${prods
              .map((p) => `${p.name} [${p.category}, ${p.price_rwf} RWF]: ${p.description} (slug:${p.slug})`)
              .join(" | ")}`,
          );
          productSlugs = prods.map((p) => p.slug);
        }
        if (menuRows && menuRows.length > 0) {
          parts.push(
            `CAFE MENU: ${menuRows
              .map((m) => `${m.name} [${m.category}, ${m.price_rwf} RWF]`)
              .join(" | ")}`,
          );
        }
        catalogSummary = parts.join("\n");
      } catch {
        // Proceed cleanly without crashing
      }
    }

    if (!runtimeApiKey) {
      return { usedLiveModel: false as const, reply: "", matchedSlugs: [] as string[] };
    }

    try {
      const systemPrompt = [
        runtimePersona ||
          "You are Winnie – Your Sales Assistant for The Rolling Pin Bakery in Kigali, Rwanda (Pickup Location: 785 KK 785 St, At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic; Official WhatsApp Ordering: +250783354419; Phone: +250 787 333 729; Email: chefericnorman@gmail.com; Online ordering 24/7).",
        "Give precise, helpful, well-structured answers grounded ONLY in the live catalogue and business facts below. Never invent products or prices.",
        "Always reply in crisp, natural conversational text without markdown asterisks (**), bullet hashes (#), or emojis.",
        `Customer language: ${data.locale.toUpperCase()} (respond fluently in English for EN, Kinyarwanda for RW, or French for FR), display currency: ${data.currency}. Currently viewing page: ${data.pathname}.`,
        catalogSummary || "",
      ]
        .filter(Boolean)
        .join("\n\n");

      const priorMessages = data.history.slice(-10).map((m) => ({
        role: m.role,
        content: m.text,
      }));

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${runtimeApiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://therollingpin.rw",
          "X-Title": "The Rolling Pin Bakery",
        },
        body: JSON.stringify({
          model: runtimeModel,
          temperature: Math.min(runtimeTemp, 0.35),
          max_tokens: 750,
          messages: [
            { role: "system", content: systemPrompt },
            ...priorMessages,
            { role: "user", content: data.message },
          ],
        }),
      });

      if (!response.ok) {
        return { usedLiveModel: false as const, reply: "", matchedSlugs: [] as string[] };
      }

      const json = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawReply = json.choices?.[0]?.message?.content ?? "";
      const cleanReply = stripMarkdownClutter(rawReply);
      const lowerMsg = `${data.message} ${cleanReply}`.toLowerCase();
      const matched = productSlugs.filter((slug) =>
        lowerMsg.includes(slug.replace(/-/g, " ")) ||
        lowerMsg.includes(slug.split("-")[0] ?? ""),
      );

      return {
        usedLiveModel: true as const,
        reply: cleanReply,
        matchedSlugs: matched.slice(0, 4),
      };
    } catch {
      return { usedLiveModel: false as const, reply: "", matchedSlugs: [] as string[] };
    }
  });

/* ============================================================================
 * DEDICATED ADMIN WINNIE AI COPILOT (Full Authorized CRUD + Saved Threads)
 * ========================================================================== */

export interface CopilotThreadMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  executedOps?: string[] | undefined;
}

export interface CopilotThreadRecord {
  id: string;
  title: string;
  messages: CopilotThreadMessage[];
  updated_at: string;
}

export interface CopilotSiteMutation {
  type: "update_site_page" | "update_business_contact";
  page?: string | undefined;
  heading?: string | undefined;
  body?: string | undefined;
  eyebrow?: string | undefined;
  phone?: string | undefined;
  whatsappPhone?: string | undefined;
  email?: string | undefined;
  address?: string | undefined;
}

export const listCopilotThreads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CopilotThreadRecord[]> => {
    await assertAdmin(context);
    try {
      const { data, error } = await context.supabase
        .from("ai_copilot_threads" as never)
        .select("id, title, messages, updated_at")
        .order("updated_at", { ascending: false })
        .limit(40);
      if (error || !Array.isArray(data)) return [];
      return data as CopilotThreadRecord[];
    } catch {
      return [];
    }
  });

export const saveCopilotThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      id: z.string().uuid().optional(),
      title: z.string().trim().min(1).max(160),
      messages: z.array(
        z.object({
          id: z.string(),
          role: z.enum(["user", "assistant"]),
          text: z.string(),
          timestamp: z.string(),
          executedOps: z.array(z.string()).optional(),
        }),
      ),
    }),
  )
  .handler(async ({ data, context }): Promise<{ id: string | null }> => {
    await assertAdmin(context);
    try {
      const now = new Date().toISOString();
      if (data.id) {
        const { error } = await context.supabase
          .from("ai_copilot_threads" as never)
          .update({ title: data.title, messages: data.messages, updated_at: now } as never)
          .eq("id", data.id);
        if (!error) return { id: data.id };
      }
      const { data: inserted, error } = await context.supabase
        .from("ai_copilot_threads" as never)
        .insert({
          admin_user_id: context.userId,
          title: data.title,
          messages: data.messages,
          updated_at: now,
        } as never)
        .select("id")
        .single();
      if (error) return { id: null };
      return { id: (inserted as { id?: string } | null)?.id ?? null };
    } catch {
      return { id: null };
    }
  });

export const deleteCopilotThread = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    await context.supabase.from("ai_copilot_threads" as never).delete().eq("id", data.id);
    return { ok: true as const };
  });

type ParsedCopilotAction =
  | {
      type: "create_product";
      name: string;
      price_rwf: number;
      category?: string;
      description?: string;
      stock_quantity?: number;
    }
  | {
      type: "update_product";
      target: string;
      price_rwf?: number;
      stock_quantity?: number;
      description?: string;
      available?: boolean;
      featured?: boolean;
      category?: string;
    }
  | { type: "delete_product"; target: string }
  | {
      type: "update_order_status";
      orderRef: string;
      status?: string;
      payment_status?: string;
    }
  | {
      type: "update_category";
      target: string;
      name?: string;
      description?: string;
      visible?: boolean;
    }
  | {
      type: "create_promotion";
      title: string;
      code?: string;
      discount_percent: number;
      placement?: string;
    }
  | {
      type: "update_site_page";
      page: string;
      heading?: string;
      body?: string;
      eyebrow?: string;
    }
  | {
      type: "update_business_contact";
      phone?: string;
      whatsappPhone?: string;
      email?: string;
      address?: string;
    };

export const winnieAdminCopilotChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      message: z.string().trim().min(1).max(2000),
      history: z.array(historyMessageSchema).max(16).optional().default([]),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);

    // Load live OpenRouter vault config + live store operational data
    let apiKey = process.env["OPENROUTER_API_KEY"] || "";
    let model = process.env["OPENROUTER_MODEL"] || "openai/gpt-4o-mini";
    let temp = 0.2;

    try {
      const cfgRes = await context.supabase
        .from("ai_provider_configs" as never)
        .select("api_key, model, temperature")
        .eq("provider", "openrouter")
        .maybeSingle();
      const cfg = cfgRes.data as { api_key?: string; model?: string; temperature?: number } | null;
      if (cfg?.api_key?.trim()) apiKey = cfg.api_key.trim();
      if (cfg?.model?.trim()) model = cfg.model.trim();
      if (typeof cfg?.temperature === "number") temp = Math.min(Number(cfg.temperature), 0.3);
    } catch {
      // Fallback to env cleanly
    }

    const [prodsRes, catsRes, ordersRes, enqRes, promosRes] = await Promise.all([
      context.supabase
        .from("products")
        .select("id, slug, name, category, price_rwf, stock_quantity, available, featured")
        .order("sort_order")
        .limit(60),
      context.supabase
        .from("categories" as never)
        .select("id, slug, name, description, visible")
        .order("sort_order")
        .limit(20),
      context.supabase
        .from("orders")
        .select("id, order_reference, status, payment_status, total_rwf, customer_name, customer_phone, created_at")
        .order("created_at", { ascending: false })
        .limit(20),
      context.supabase
        .from("contact_enquiries")
        .select("id, name, subject, status, created_at")
        .order("created_at", { ascending: false })
        .limit(15),
      context.supabase
        .from("promotions" as never)
        .select("id, title, code, discount_percent, active")
        .limit(20),
    ]);

    const liveProds = (prodsRes.data ?? []) as unknown as Array<{
      id: string;
      slug: string;
      name: string;
      category: string;
      price_rwf: number;
      stock_quantity?: number;
      available: boolean;
      featured: boolean;
    }>;
    const liveCats = (catsRes.data ?? []) as unknown as Array<{ id: string; slug: string; name: string; visible: boolean }>;
    const liveOrders = (ordersRes.data ?? []) as unknown as Array<{
      id: string;
      order_reference?: string | null;
      status: string;
      payment_status?: string | null;
      total_rwf: number;
      customer_name?: string | null;
    }>;

    const executedOps: string[] = [];
    const siteMutations: CopilotSiteMutation[] = [];

    async function executeCopilotActions(actions: ParsedCopilotAction[]) {
      for (const act of actions) {
        if (act.type === "create_product" && act.name) {
          const slug = act.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
          const { error } = await context.supabase.from("products").upsert(
            {
              slug,
              name: act.name,
              description: act.description || `${act.name} freshly crafted at The Rolling Pin Bakery.`,
              category: act.category || "Pastries & Treats",
              price_rwf: Math.max(0, Math.round(act.price_rwf || 0)),
              stock_quantity: act.stock_quantity ?? 15,
              image_key: "viennoiserie",
              available: true,
              featured: false,
              sort_order: liveProds.length + 1,
            } as never,
            { onConflict: "slug" },
          );
          if (!error) executedOps.push(`Created/updated product "${act.name}" (${act.price_rwf} RWF)`);
        } else if (act.type === "update_product" && act.target) {
          const tLower = act.target.toLowerCase();
          const found = liveProds.find(
            (p) => p.slug === tLower || p.name.toLowerCase() === tLower || p.name.toLowerCase().includes(tLower),
          );
          if (found) {
            const patch: Record<string, unknown> = {};
            if (typeof act.price_rwf === "number") patch["price_rwf"] = Math.max(0, Math.round(act.price_rwf));
            if (typeof act.stock_quantity === "number") patch["stock_quantity"] = Math.max(0, Math.round(act.stock_quantity));
            if (act.description) patch["description"] = act.description;
            if (typeof act.available === "boolean") patch["available"] = act.available;
            if (typeof act.featured === "boolean") patch["featured"] = act.featured;
            if (act.category) patch["category"] = act.category;
            if (Object.keys(patch).length > 0) {
              const { error } = await context.supabase.from("products").update(patch as never).eq("id", found.id);
              if (!error) executedOps.push(`Updated "${found.name}" (${Object.keys(patch).join(", ")})`);
            }
          }
        } else if (act.type === "delete_product" && act.target) {
          const tLower = act.target.toLowerCase();
          const found = liveProds.find(
            (p) => p.slug === tLower || p.name.toLowerCase() === tLower || p.name.toLowerCase().includes(tLower),
          );
          if (found) {
            const { error } = await context.supabase.from("products").delete().eq("id", found.id);
            if (error) {
              await context.supabase.from("products").update({ available: false } as never).eq("id", found.id);
              executedOps.push(`Archived "${found.name}" (linked to existing order)`);
            } else {
              executedOps.push(`Deleted product "${found.name}"`);
            }
          }
        } else if (act.type === "update_order_status" && act.orderRef) {
          const refUpper = act.orderRef.toUpperCase();
          const match = liveOrders.find(
            (o) =>
              o.id.toUpperCase().startsWith(refUpper) ||
              (o.order_reference && o.order_reference.toUpperCase().includes(refUpper)),
          );
          if (match) {
            const patch: Record<string, unknown> = {};
            if (act.status) patch["status"] = act.status;
            if (act.payment_status) patch["payment_status"] = act.payment_status;
            if (Object.keys(patch).length > 0) {
              const { error } = await context.supabase.from("orders").update(patch as never).eq("id", match.id);
              if (!error) {
                executedOps.push(`Updated order ${match.order_reference || match.id.slice(0, 8)} (${Object.values(patch).join(" · ")})`);
              }
            }
          }
        } else if (act.type === "update_category" && act.target) {
          const tLower = act.target.toLowerCase();
          const cat = liveCats.find((c) => c.slug === tLower || c.name.toLowerCase() === tLower);
          if (cat) {
            const patch: Record<string, unknown> = {};
            if (act.name) patch["name"] = act.name;
            if (act.description) patch["description"] = act.description;
            if (typeof act.visible === "boolean") patch["visible"] = act.visible;
            if (Object.keys(patch).length > 0) {
              const { error } = await context.supabase.from("categories" as never).update(patch as never).eq("id", cat.id);
              if (!error) executedOps.push(`Updated category "${cat.name}"`);
            }
          }
        } else if (act.type === "create_promotion" && act.title) {
          const slug = act.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
          const { error } = await context.supabase.from("promotions" as never).upsert(
            {
              slug,
              title: act.title,
              subtitle: `${act.discount_percent}% seasonal offer`,
              code: act.code?.toUpperCase() || null,
              discount_percent: Math.min(90, Math.max(0, act.discount_percent || 10)),
              placement: act.placement || "homepage_promo",
              promotion_type: "Special Offer",
              active: true,
            } as never,
            { onConflict: "slug" },
          );
          if (!error) executedOps.push(`Created promotion "${act.title}" (-${act.discount_percent}%)`);
        } else if (act.type === "update_site_page" && act.page) {
          siteMutations.push({
            type: "update_site_page",
            page: act.page,
            heading: act.heading,
            body: act.body,
            eyebrow: act.eyebrow,
          });
          executedOps.push(`Published copy change on ${act.page} page`);
        } else if (act.type === "update_business_contact") {
          siteMutations.push({
            type: "update_business_contact",
            phone: act.phone,
            whatsappPhone: act.whatsappPhone,
            email: act.email,
            address: act.address,
          });
          executedOps.push("Updated published business contact details");
        }
      }
    }

    let replyText = "";
    if (apiKey) {
      try {
        const snapshot = [
          `LIVE STORE SNAPSHOT (Authorized Admin Session — NEVER ask the admin to log in or re-authenticate):`,
          `Products (${liveProds.length}): ${liveProds.map((p) => `${p.name} [${p.category}, ${p.price_rwf} RWF, stock:${p.stock_quantity ?? 0}, available:${p.available}]`).join("; ")}`,
          `Categories: ${liveCats.map((c) => `${c.name} (slug:${c.slug}, visible:${c.visible})`).join(", ")}`,
          `Recent Orders (${liveOrders.length}): ${liveOrders.slice(0, 10).map((o) => `${o.order_reference || o.id.slice(0, 8)} (${o.status}/${o.payment_status ?? "pending"}, ${o.total_rwf} RWF, ${o.customer_name ?? "Guest"})`).join("; ")}`,
          `Recent Enquiries: ${(enqRes.data ?? []).slice(0, 8).map((e: { name: string; subject: string; status: string }) => `${e.name}: ${e.subject} [${e.status}]`).join("; ")}`,
          `Promotions: ${(promosRes.data ?? []).map((p: { title: string; code?: string; active: boolean }) => `${p.title} (${p.code || "no-code"}, active:${p.active})`).join("; ")}`,
        ].join("\n");

        const sysPrompt = [
          "You are Winnie AI Copilot — the dedicated internal operations & CMS assistant inside The Rolling Pin Bakery Admin Dashboard.",
          "The user talking to you IS ALREADY AN AUTHORIZED ADMINISTRATOR. NEVER ask them to authenticate or sign in. Immediately execute requested CRUD changes by emitting an <ACTIONS> JSON array alongside a clear, helpful plain-text explanation.",
          "Focus on precision, thoroughness, and real figures from the live snapshot below.",
          'When performing CRUD actions, append a single valid JSON block wrapped in <ACTIONS>[...]</ACTIONS> using ONLY these schemas:\n- {"type":"create_product","name":"...","price_rwf":1500,"category":"Existing Category Name","description":"...","stock_quantity":20}\n- {"type":"update_product","target":"product name or slug","price_rwf":1500,"stock_quantity":20,"description":"...","available":true,"featured":false,"category":"..."}\n- {"type":"delete_product","target":"product name or slug"}\n- {"type":"update_order_status","orderRef":"TRP-...","status":"confirmed","payment_status":"paid"}\n- {"type":"update_category","target":"slug or name","name":"...","description":"...","visible":true}\n- {"type":"create_promotion","title":"...","code":"...","discount_percent":15,"placement":"homepage_promo"}\n- {"type":"update_site_page","page":"home","heading":"...","body":"...","eyebrow":"..."}\n- {"type":"update_business_contact","phone":"...","whatsappPhone":"...","email":"...","address":"..."}',
          snapshot,
        ].join("\n\n");

        const prior = data.history.slice(-14).map((m) => ({ role: m.role, content: m.text }));
        const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "HTTP-Referer": "https://therollingpin.rw/admin",
            "X-Title": "Winnie AI Admin Copilot",
          },
          body: JSON.stringify({
            model,
            temperature: temp,
            max_tokens: 1000,
            messages: [
              { role: "system", content: sysPrompt },
              ...prior,
              { role: "user", content: data.message },
            ],
          }),
        });

        if (resp.ok) {
          const json = (await resp.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const raw = json.choices?.[0]?.message?.content ?? "";
          const actionMatch = raw.match(/<ACTIONS>([\s\S]*?)<\/ACTIONS>/i);
          if (actionMatch?.[1]) {
            try {
              const parsed = JSON.parse(actionMatch[1].trim()) as ParsedCopilotAction[];
              if (Array.isArray(parsed) && parsed.length > 0) {
                await executeCopilotActions(parsed);
              }
            } catch {
              // Ignore malformed JSON gracefully
            }
          }
          replyText = stripMarkdownClutter(raw.replace(/<ACTIONS>[\s\S]*?<\/ACTIONS>/gi, ""));
        }
      } catch {
        // Fall through cleanly to deterministic Copilot
      }
    }

    if (!replyText) {
      // Deterministic authorized Admin Copilot fallback when OpenRouter key is not active
      const lower = data.message.toLowerCase();
      const priceMatch = data.message.match(/set\s+(?:the\s+)?price\s+(?:of|for)\s+(.+?)\s+to\s+(\d+)/i);
      const stockMatch = data.message.match(/set\s+(?:the\s+)?stock\s+(?:of|for)\s+(.+?)\s+to\s+(\d+)/i);
      const addProdMatch = data.message.match(/^(?:add|create)\s+product\s+(.+?)\s+(\d+)(?:\s+in\s+(.+))?$/i);
      const delProdMatch = data.message.match(/^(?:delete|remove)\s+product\s+(.+)$/i);

      if (priceMatch) {
        await executeCopilotActions([
          { type: "update_product", target: priceMatch[1]!.trim(), price_rwf: Number(priceMatch[2]) },
        ]);
        replyText = executedOps.length
          ? `Done! ${executedOps.join(". ")}.`
          : `Could not find a matching product named "${priceMatch[1]!.trim()}". Currently ${liveProds.length} products are active.`;
      } else if (stockMatch) {
        await executeCopilotActions([
          { type: "update_product", target: stockMatch[1]!.trim(), stock_quantity: Number(stockMatch[2]) },
        ]);
        replyText = executedOps.length
          ? `Stock updated: ${executedOps.join(". ")}.`
          : `Could not find a matching product named "${stockMatch[1]!.trim()}".`;
      } else if (addProdMatch) {
        await executeCopilotActions([
          {
            type: "create_product",
            name: addProdMatch[1]!.trim(),
            price_rwf: Number(addProdMatch[2]),
            category: addProdMatch[3]?.trim() || "Pastries & Treats",
          },
        ]);
        replyText = `Product saved live in Supabase: ${executedOps.join(". ")}.`;
      } else if (delProdMatch) {
        await executeCopilotActions([{ type: "delete_product", target: delProdMatch[1]!.trim() }]);
        replyText = executedOps.length
          ? `Done: ${executedOps.join(". ")}.`
          : `No product matching "${delProdMatch[1]!.trim()}" was found.`;
      } else if (/\b(summary|overview|report|orders|revenue|inventory|stock)\b/.test(lower)) {
        const rev = liveOrders.reduce((s, o) => s + (o.status !== "cancelled" ? o.total_rwf : 0), 0);
        const lowStock = liveProds.filter((p) => (p.stock_quantity ?? 0) <= 5).map((p) => p.name);
        replyText = `Live Operations Summary: ${liveProds.length} products active across ${liveCats.length} categories, ${liveOrders.length} recent orders totaling ${rev.toLocaleString()} RWF.${lowStock.length ? ` Low stock alert: ${lowStock.join(", ")}.` : " All inventory levels look healthy."}`;
      } else {
        replyText = `Ready! You have ${liveProds.length} products, ${liveCats.length} categories, and ${liveOrders.length} recent orders loaded. You can instruct me directly to create/update/delete products, adjust prices or stock, update order statuses, create promotions, or update website page text.`;
      }
    }

    return {
      reply: replyText,
      executedOps,
      siteMutations,
      usedModel: apiKey ? model : "built-in-copilot",
    };
  });
