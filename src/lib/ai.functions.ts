import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { bakeryPhotos } from "@/assets/bakery";
import { photos } from "@/data/book";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import { extractBakeryStoragePath } from "@/lib/commerce.functions";
import { recordSystemCheckpoint } from "@/lib/rollback.functions";
import {
  cloneSiteDocument,
  mergeSiteDocumentWithDefaults,
  type PageKey,
  type PageSection,
  type SiteDocument,
} from "@/lib/site-config";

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
      image_url?: string;
      image_key?: string;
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
      image_url?: string;
      image_key?: string;
    }
  | {
      type: "update_product_image";
      target: string;
      image_url?: string;
      image_key?: string;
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
      image_url?: string;
      image_key?: string;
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
      sectionId?: string;
      sectionLabel?: string;
      heading?: string;
      subheading?: string;
      body?: string;
      eyebrow?: string;
      imageUrl?: string;
      imageKey?: string;
      imageAlt?: string;
      imageCaption?: string;
      visible?: boolean;
    }
  | {
      type: "add_site_section";
      page: string;
      label?: string;
      layout?: string;
      eyebrow?: string;
      heading: string;
      body?: string;
      imageUrl?: string;
      imageKey?: string;
      imageAlt?: string;
      imageCaption?: string;
    }
  | {
      type: "delete_site_section";
      page: string;
      sectionId?: string;
      sectionLabel?: string;
      imageOnly?: boolean;
    }
  | {
      type: "add_media_asset";
      name: string;
      url: string;
      caption?: string;
    }
  | {
      type: "delete_media_asset";
      target: string;
    }
  | {
      type: "update_business_contact";
      phone?: string;
      whatsappPhone?: string;
      email?: string;
      address?: string;
    };

function normalizeCopilotPageKey(rawPage: string): PageKey {
  const clean = rawPage.toLowerCase().trim();
  if (clean.includes("about") || clean.includes("story")) return "about";
  if (clean.includes("collection")) return "collections";
  if (clean.includes("shop")) return "shop";
  if (clean.includes("menu")) return "menu";
  if (clean.includes("custom") && clean.includes("cake")) return "custom-cake";
  if (clean.includes("chef")) return "head-chef";
  if (clean.includes("creation")) return "creations";
  if (clean.includes("recipe")) return "recipes";
  if (clean.includes("book")) return "master-book";
  if (clean.includes("blog")) return "blog";
  if (clean.includes("contact")) return "contact";
  return "home";
}

function findPageSection(sections: PageSection[], sectionId?: string, sectionLabel?: string): PageSection | undefined {
  if (sectionId) {
    const byId = sections.find((s) => s.id.toLowerCase() === sectionId.toLowerCase());
    if (byId) return byId;
  }
  if (sectionLabel) {
    const lbl = sectionLabel.toLowerCase();
    const byLbl = sections.find(
      (s) => s.label.toLowerCase().includes(lbl) || s.heading.toLowerCase().includes(lbl) || s.id.toLowerCase().includes(lbl),
    );
    if (byLbl) return byLbl;
  }
  return sections[0];
}

export const winnieAdminCopilotChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      message: z.string().trim().min(1).max(2000),
      history: z.array(historyMessageSchema).max(16).optional().default([]),
      attachedImages: z
        .array(z.object({ name: z.string(), url: z.string() }))
        .max(5)
        .optional()
        .default([]),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const adminUser = await context.supabase.auth.getUser();
    const actorEmail = adminUser.data.user?.email || "administrator";

    // Load live OpenRouter vault config + live store operational, CMS & Storage data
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

    const [prodsRes, catsRes, ordersRes, enqRes, promosRes, mediaRes, siteDocRes, storageListRes] = await Promise.all([
      context.supabase
        .from("products")
        .select("id, slug, name, category, price_rwf, stock_quantity, image_key, image_url, available, featured")
        .order("sort_order")
        .limit(60),
      context.supabase
        .from("categories" as never)
        .select("id, slug, name, description, image_key, image_url, visible")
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
      context.supabase
        .from("media_assets" as never)
        .select("id, name, url, caption, alt, source")
        .order("created_at", { ascending: false })
        .limit(100),
      context.supabase
        .from("site_documents" as never)
        .select("draft_json, published_json")
        .eq("key", "main")
        .maybeSingle(),
      context.supabase.storage
        .from("bakery-media")
        .list("uploads", { limit: 100, sortBy: { column: "created_at", order: "desc" } })
        .catch(() => ({ data: [] })),
    ]);

    const liveProds = (prodsRes.data ?? []) as unknown as Array<{
      id: string;
      slug: string;
      name: string;
      category: string;
      price_rwf: number;
      stock_quantity?: number;
      image_key?: string | null;
      image_url?: string | null;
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
    const liveMedia = (mediaRes.data ?? []) as unknown as Array<{
      id: string;
      name: string;
      url: string;
      caption?: string;
      source?: string;
    }>;
    const liveStorageFiles = (Array.isArray(storageListRes.data) ? storageListRes.data : [])
      .filter((f: { name?: string; id?: string | null }) => Boolean(f.name) && f.id !== null)
      .map((f: { name: string }) => {
        const storagePath = `uploads/${f.name}`;
        const { data: pub } = context.supabase.storage.from("bakery-media").getPublicUrl(storagePath);
        return { name: f.name, storagePath, publicUrl: pub?.publicUrl || "" };
      });

    const rawSiteRow = siteDocRes.data as { draft_json?: Partial<SiteDocument>; published_json?: Partial<SiteDocument> } | null;
    const workingSiteDoc: SiteDocument = mergeSiteDocumentWithDefaults(rawSiteRow?.published_json ?? rawSiteRow?.draft_json);
    const previousSiteDoc: SiteDocument = cloneSiteDocument(workingSiteDoc);
    let siteDocDirty = false;
    const siteChangeDescriptions: string[] = [];

    const executedOps: string[] = [];
    const siteMutations: CopilotSiteMutation[] = [];

    async function executeCopilotActions(actions: ParsedCopilotAction[]) {
      for (const act of actions) {
        if (act.type === "create_product" && act.name) {
          const slug = act.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
          const payload = {
            slug,
            name: act.name,
            description: act.description || `${act.name} freshly crafted at The Rolling Pin Bakery.`,
            category: act.category || "Pastries & Treats",
            price_rwf: Math.max(0, Math.round(act.price_rwf || 0)),
            stock_quantity: act.stock_quantity ?? 15,
            image_key: act.image_key ?? (act.image_url ? null : "viennoiserie"),
            image_url: act.image_url ?? null,
            available: true,
            featured: false,
            sort_order: liveProds.length + 1,
          };
          const { data: inserted, error } = await context.supabase
            .from("products")
            .upsert(payload as never, { onConflict: "slug" })
            .select("*")
            .maybeSingle();
          if (!error) {
            executedOps.push(`Created/updated product "${act.name}" (${act.price_rwf} RWF)`);
            await recordSystemCheckpoint(context.supabase, {
              actorId: context.userId,
              actorEmail,
              actorType: "ai_agent",
              module: "products",
              action: "create",
              targetTable: "products",
              targetId: (inserted as { id?: string } | null)?.id ?? null,
              summary: `Winnie Copilot created product "${act.name}"`,
              previousData: null,
              nextData: inserted,
            });
          }
        } else if ((act.type === "update_product" || act.type === "update_product_image") && act.target) {
          const tLower = act.target.toLowerCase();
          const found = liveProds.find(
            (p) => p.slug === tLower || p.name.toLowerCase() === tLower || p.name.toLowerCase().includes(tLower),
          );
          if (found) {
            const { data: prev } = await context.supabase.from("products").select("*").eq("id", found.id).maybeSingle();
            const patch: Record<string, unknown> = {};
            if (act.type === "update_product") {
              if (typeof act.price_rwf === "number") patch["price_rwf"] = Math.max(0, Math.round(act.price_rwf));
              if (typeof act.stock_quantity === "number") patch["stock_quantity"] = Math.max(0, Math.round(act.stock_quantity));
              if (act.description) patch["description"] = act.description;
              if (typeof act.available === "boolean") patch["available"] = act.available;
              if (typeof act.featured === "boolean") patch["featured"] = act.featured;
              if (act.category) patch["category"] = act.category;
            }
            if (act.image_url !== undefined) patch["image_url"] = act.image_url || null;
            if (act.image_key !== undefined) patch["image_key"] = act.image_key || null;
            if (Object.keys(patch).length > 0) {
              const { data: updated, error } = await context.supabase
                .from("products")
                .update(patch as never)
                .eq("id", found.id)
                .select("*")
                .maybeSingle();
              if (!error) {
                executedOps.push(`Updated "${found.name}" (${Object.keys(patch).join(", ")})`);
                await recordSystemCheckpoint(context.supabase, {
                  actorId: context.userId,
                  actorEmail,
                  actorType: "ai_agent",
                  module: "products",
                  action: "update",
                  targetTable: "products",
                  targetId: found.id,
                  summary: `Winnie Copilot updated "${found.name}"`,
                  previousData: prev,
                  nextData: updated,
                });
              }
            }
          }
        } else if (act.type === "delete_product" && act.target) {
          const tLower = act.target.toLowerCase();
          const found = liveProds.find(
            (p) => p.slug === tLower || p.name.toLowerCase() === tLower || p.name.toLowerCase().includes(tLower),
          );
          if (found) {
            const { data: prev } = await context.supabase.from("products").select("*").eq("id", found.id).maybeSingle();
            const { error } = await context.supabase.from("products").delete().eq("id", found.id);
            if (error) {
              await context.supabase.from("products").update({ available: false } as never).eq("id", found.id);
              executedOps.push(`Archived "${found.name}" (linked to existing order)`);
              await recordSystemCheckpoint(context.supabase, {
                actorId: context.userId,
                actorEmail,
                actorType: "ai_agent",
                module: "products",
                action: "update",
                targetTable: "products",
                targetId: found.id,
                summary: `Winnie Copilot archived "${found.name}"`,
                previousData: prev,
                nextData: { ...(prev as Record<string, unknown>), available: false },
              });
            } else {
              executedOps.push(`Deleted product "${found.name}"`);
              await recordSystemCheckpoint(context.supabase, {
                actorId: context.userId,
                actorEmail,
                actorType: "ai_agent",
                module: "products",
                action: "delete",
                targetTable: "products",
                targetId: found.id,
                summary: `Winnie Copilot deleted product "${found.name}"`,
                previousData: prev,
                nextData: null,
              });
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
            const { data: prev } = await context.supabase.from("orders").select("*").eq("id", match.id).maybeSingle();
            const patch: Record<string, unknown> = {};
            if (act.status) patch["status"] = act.status;
            if (act.payment_status) patch["payment_status"] = act.payment_status;
            if (Object.keys(patch).length > 0) {
              const { data: updated, error } = await context.supabase
                .from("orders")
                .update(patch as never)
                .eq("id", match.id)
                .select("*")
                .maybeSingle();
              if (!error) {
                executedOps.push(`Updated order ${match.order_reference || match.id.slice(0, 8)} (${Object.values(patch).join(" · ")})`);
                await recordSystemCheckpoint(context.supabase, {
                  actorId: context.userId,
                  actorEmail,
                  actorType: "ai_agent",
                  module: "orders",
                  action: "update",
                  targetTable: "orders",
                  targetId: match.id,
                  summary: `Winnie Copilot updated order ${match.order_reference || match.id.slice(0, 8)}`,
                  previousData: prev,
                  nextData: updated,
                });
              }
            }
          }
        } else if (act.type === "update_category" && act.target) {
          const tLower = act.target.toLowerCase();
          const cat = liveCats.find((c) => c.slug === tLower || c.name.toLowerCase() === tLower);
          if (cat) {
            const { data: prev } = await context.supabase.from("categories" as never).select("*").eq("id", cat.id).maybeSingle();
            const patch: Record<string, unknown> = {};
            if (act.name) patch["name"] = act.name;
            if (act.description) patch["description"] = act.description;
            if (typeof act.visible === "boolean") patch["visible"] = act.visible;
            if (act.image_url !== undefined) patch["image_url"] = act.image_url || null;
            if (act.image_key !== undefined) patch["image_key"] = act.image_key || null;
            if (Object.keys(patch).length > 0) {
              const { data: updated, error } = await context.supabase
                .from("categories" as never)
                .update(patch as never)
                .eq("id", cat.id)
                .select("*")
                .maybeSingle();
              if (!error) {
                executedOps.push(`Updated category "${cat.name}"`);
                await recordSystemCheckpoint(context.supabase, {
                  actorId: context.userId,
                  actorEmail,
                  actorType: "ai_agent",
                  module: "categories",
                  action: "update",
                  targetTable: "categories",
                  targetId: cat.id,
                  summary: `Winnie Copilot updated category "${cat.name}"`,
                  previousData: prev,
                  nextData: updated,
                });
              }
            }
          }
        } else if (act.type === "create_promotion" && act.title) {
          const slug = act.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
          const { data: upserted, error } = await context.supabase
            .from("promotions" as never)
            .upsert(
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
            )
            .select("*")
            .maybeSingle();
          if (!error) {
            executedOps.push(`Created promotion "${act.title}" (-${act.discount_percent}%)`);
            await recordSystemCheckpoint(context.supabase, {
              actorId: context.userId,
              actorEmail,
              actorType: "ai_agent",
              module: "promotions",
              action: "create",
              targetTable: "promotions",
              targetId: (upserted as { id?: string } | null)?.id ?? null,
              summary: `Winnie Copilot created promotion "${act.title}"`,
              previousData: null,
              nextData: upserted,
            });
          }
        } else if (act.type === "add_media_asset" && act.url) {
          const { data: inserted, error } = await context.supabase
            .from("media_assets" as never)
            .insert({
              name: act.name || "Copilot Image",
              url: act.url,
              caption: act.caption || act.name || "Added via Winnie Copilot",
              alt: act.caption || act.name || "Bakery image",
              source: "copilot-upload",
            } as never)
            .select("*")
            .maybeSingle();
          if (!error) {
            executedOps.push(`Added image "${act.name}" to Media Library`);
            await recordSystemCheckpoint(context.supabase, {
              actorId: context.userId,
              actorEmail,
              actorType: "ai_agent",
              module: "media_assets",
              action: "create",
              targetTable: "media_assets",
              targetId: (inserted as { id?: string } | null)?.id ?? null,
              summary: `Winnie Copilot added media "${act.name}"`,
              previousData: null,
              nextData: inserted,
            });
          }
        } else if (act.type === "delete_media_asset" && act.target) {
          const tLower = act.target.toLowerCase();
          const matchedMedia = liveMedia.find(
            (m) =>
              m.id === act.target ||
              m.url.toLowerCase() === tLower ||
              m.name.toLowerCase().includes(tLower) ||
              m.url.toLowerCase().includes(tLower),
          );
          const matchedStorage = liveStorageFiles.find(
            (f) =>
              f.storagePath.toLowerCase() === tLower ||
              f.publicUrl.toLowerCase() === tLower ||
              f.name.toLowerCase().includes(tLower),
          );
          if (matchedMedia || matchedStorage) {
            const urlToRemove = matchedMedia?.url || matchedStorage?.publicUrl || "";
            const storagePath = matchedStorage?.storagePath || extractBakeryStoragePath(urlToRemove);
            let prevMedia: unknown = null;
            if (matchedMedia) {
              const { data: prev } = await context.supabase
                .from("media_assets" as never)
                .select("*")
                .eq("id", matchedMedia.id)
                .maybeSingle();
              prevMedia = prev;
              await context.supabase.from("media_assets" as never).delete().eq("id", matchedMedia.id);
            }
            if (storagePath) {
              await context.supabase.storage.from("bakery-media").remove([storagePath]);
            }
            const label = matchedMedia?.name || matchedStorage?.name || act.target;
            executedOps.push(`Deleted image "${label}" from Media Library & Storage`);
            await recordSystemCheckpoint(context.supabase, {
              actorId: context.userId,
              actorEmail,
              actorType: "ai_agent",
              module: "media_assets",
              action: "delete",
              targetTable: "media_assets",
              targetId: matchedMedia?.id ?? null,
              summary: `Winnie Copilot deleted media "${label}"`,
              previousData: prevMedia,
              nextData: null,
            });
          } else {
            // Check built-in curated photos by key/caption
            const builtin = [...Object.values(bakeryPhotos), ...Object.values(photos)].find(
              (p) => p.key.toLowerCase() === tLower || p.caption.toLowerCase().includes(tLower) || p.src === act.target,
            );
            if (builtin) {
              workingSiteDoc.hiddenMediaUrls = Array.from(new Set([...(workingSiteDoc.hiddenMediaUrls ?? []), builtin.src]));
              workingSiteDoc.mediaLibrary = workingSiteDoc.mediaLibrary.filter((m) => m.url !== builtin.src);
              siteDocDirty = true;
              const desc = `Winnie Copilot removed built-in media "${builtin.key}" from gallery`;
              siteChangeDescriptions.push(desc);
              executedOps.push(`Removed "${builtin.key}" from Media Library`);
            }
          }
        } else if (act.type === "update_site_page" && act.page) {
          const pg = normalizeCopilotPageKey(act.page);
          const sections = workingSiteDoc.pages[pg] ?? [];
          const targetSection = findPageSection(sections, act.sectionId, act.sectionLabel);
          if (targetSection) {
            if (act.heading !== undefined) targetSection.heading = act.heading;
            if (act.subheading !== undefined) targetSection.subheading = act.subheading;
            if (act.eyebrow !== undefined) targetSection.eyebrow = act.eyebrow;
            if (act.body !== undefined) targetSection.body = act.body;
            if (act.imageUrl !== undefined) {
              targetSection.imageUrl = act.imageUrl || undefined;
              if (act.imageUrl) targetSection.imageKey = undefined;
            }
            if (act.imageKey !== undefined) {
              targetSection.imageKey = act.imageKey || undefined;
              if (act.imageKey && act.imageUrl === undefined) targetSection.imageUrl = undefined;
            }
            if (act.imageAlt !== undefined) targetSection.imageAlt = act.imageAlt;
            if (act.imageCaption !== undefined) targetSection.imageCaption = act.imageCaption;
            if (typeof act.visible === "boolean") targetSection.visible = act.visible;
            siteDocDirty = true;
            const desc = `Updated ${pg} -> "${targetSection.label}"`;
            siteChangeDescriptions.push(desc);
            executedOps.push(`Published update on ${pg} page (${targetSection.label})`);
          }
          siteMutations.push({
            type: "update_site_page",
            page: pg,
            heading: act.heading,
            body: act.body,
            eyebrow: act.eyebrow,
          });
        } else if (act.type === "add_site_section" && act.page && act.heading) {
          const pg = normalizeCopilotPageKey(act.page);
          const list = workingSiteDoc.pages[pg] ?? [];
          const newSec: PageSection = {
            id: `${pg}-copilot-${Date.now()}`,
            label: act.label || "Custom Image & Story Section",
            eyebrow: act.eyebrow || "The Rolling Pin",
            heading: act.heading,
            body: act.body || "",
            imageUrl: act.imageUrl || undefined,
            imageKey: act.imageUrl ? undefined : act.imageKey || "heroAssortment",
            imageAlt: act.imageAlt || act.heading,
            imageCaption: act.imageCaption || "",
            layout: (act.layout as PageSection["layout"]) || "editorial-split",
            visible: true,
            order: list.length + 1,
            custom: true,
          };
          list.push(newSec);
          workingSiteDoc.pages[pg] = list;
          siteDocDirty = true;
          const desc = `Added new section "${newSec.label}" on ${pg} page`;
          siteChangeDescriptions.push(desc);
          executedOps.push(`Added section "${newSec.label}" with image on ${pg} page`);
        } else if (act.type === "delete_site_section" && act.page) {
          const pg = normalizeCopilotPageKey(act.page);
          const list = workingSiteDoc.pages[pg] ?? [];
          const target = findPageSection(list, act.sectionId, act.sectionLabel);
          if (target) {
            if (act.imageOnly || !target.custom) {
              target.imageUrl = undefined;
              target.imageKey = undefined;
              target.imageAlt = undefined;
              target.imageCaption = undefined;
              executedOps.push(`Removed image from ${pg} -> "${target.label}"`);
            } else {
              workingSiteDoc.pages[pg] = list.filter((s) => s.id !== target.id);
              executedOps.push(`Deleted custom section "${target.label}" from ${pg} page`);
            }
            siteDocDirty = true;
            siteChangeDescriptions.push(`Deleted image/section "${target.label}" on ${pg}`);
          }
        } else if (act.type === "update_business_contact") {
          if (act.phone) {
            workingSiteDoc.business.phone = act.phone;
            workingSiteDoc.business.phoneDisplay = act.phone;
          }
          if (act.whatsappPhone) workingSiteDoc.business.whatsappPhone = act.whatsappPhone;
          if (act.email) workingSiteDoc.business.email = act.email;
          if (act.address) workingSiteDoc.business.address = act.address;
          siteDocDirty = true;
          siteChangeDescriptions.push("Updated published business contact details");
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

    const attachedImageContext = data.attachedImages.length
      ? `ATTACHED IMAGES UPLOADED IN THIS MESSAGE (ready to embed directly as imageUrl or image_url):\n${data.attachedImages.map((img) => `- ${img.name}: ${img.url}`).join("\n")}`
      : "";

    let replyText = "";
    if (apiKey) {
      try {
        const cmsSummary = (Object.keys(workingSiteDoc.pages) as PageKey[])
          .map((pg) => {
            const secs = workingSiteDoc.pages[pg] ?? [];
            return `${pg}: [${secs
              .map(
                (s) =>
                  `${s.id}(label:"${s.label}", heading:"${s.heading}", image:${s.imageUrl || s.imageKey || "none"}, visible:${s.visible})`,
              )
              .join(" | ")}]`;
          })
          .join("\n");

        const snapshot = [
          `LIVE STORE, CMS & STORAGE SNAPSHOT (Authorized Admin Session — NEVER ask the admin to sign in):`,
          attachedImageContext,
          `Products (${liveProds.length}): ${liveProds.map((p) => `${p.name} [${p.category}, ${p.price_rwf} RWF, stock:${p.stock_quantity ?? 0}, img:${p.image_url || p.image_key || "none"}]`).join("; ")}`,
          `Categories: ${liveCats.map((c) => `${c.name} (slug:${c.slug}, visible:${c.visible})`).join(", ")}`,
          `Recent Orders (${liveOrders.length}): ${liveOrders.slice(0, 10).map((o) => `${o.order_reference || o.id.slice(0, 8)} (${o.status}/${o.payment_status ?? "pending"}, ${o.total_rwf} RWF, ${o.customer_name ?? "Guest"})`).join("; ")}`,
          `CMS Pages & Current Images:\n${cmsSummary}`,
          `Media Library (${liveMedia.length}): ${liveMedia.slice(0, 25).map((m) => `${m.name} (${m.url})`).join("; ") || "Empty"}`,
          `Storage Bucket "bakery-media" Files (${liveStorageFiles.length}): ${liveStorageFiles.slice(0, 25).map((f) => `${f.name} [${f.storagePath}] -> ${f.publicUrl}`).join("; ") || "Empty"}`,
          `Built-in Curated Photo Keys: ${Object.values(bakeryPhotos).map((p) => p.key).join(", ")}, ${Object.values(photos).map((p) => p.key).join(", ")}`,
          `Recent Enquiries: ${(enqRes.data ?? []).slice(0, 8).map((e: { name: string; subject: string; status: string }) => `${e.name}: ${e.subject} [${e.status}]`).join("; ")}`,
          `Promotions: ${(promosRes.data ?? []).map((p: { title: string; code?: string; active: boolean }) => `${p.title} (${p.code || "no-code"}, active:${p.active})`).join("; ")}`,
        ]
          .filter(Boolean)
          .join("\n");

        const sysPrompt = [
          "You are Winnie AI Copilot — the internal operations, CMS, and File Storage assistant inside The Rolling Pin Bakery Admin Dashboard.",
          "The user talking to you IS ALREADY AN AUTHORIZED ADMINISTRATOR. NEVER ask them to authenticate or sign in. Immediately execute requested CRUD changes across Database, CMS pages (including About, Home, Shop, Menu, etc.), and File Storage (bakery-media) by emitting an <ACTIONS> JSON array alongside a precise plain-text explanation.",
          "For replacing/adding/deleting page images on any page (e.g. About page hero/story/team/quality/craftsmanship images), inspect the CMS Pages snapshot above for exact sectionId (e.g. about-hero, about-story, about-quality, about-craft, about-founder, about-team) and emit update_site_page / add_site_section / delete_site_section actions.",
          'When performing CRUD actions, append a single valid JSON block wrapped in <ACTIONS>[...]</ACTIONS> using ONLY these schemas:\n- {"type":"create_product","name":"...","price_rwf":1500,"category":"Existing Category","description":"...","stock_quantity":20,"image_url":"..."}\n- {"type":"update_product","target":"name or slug","price_rwf":1500,"stock_quantity":20,"image_url":"...","image_key":"..."}\n- {"type":"update_product_image","target":"name or slug","image_url":"https://... or empty string to remove","image_key":"..."}\n- {"type":"delete_product","target":"name or slug"}\n- {"type":"update_order_status","orderRef":"TRP-...","status":"confirmed","payment_status":"paid"}\n- {"type":"update_category","target":"slug or name","name":"...","description":"...","visible":true,"image_url":"..."}\n- {"type":"create_promotion","title":"...","code":"...","discount_percent":15,"placement":"homepage_promo"}\n- {"type":"update_site_page","page":"about|home|shop|menu|...","sectionId":"about-hero","sectionLabel":"About Hero Banner","heading":"...","eyebrow":"...","body":"...","imageUrl":"https://... or empty string to remove","imageKey":"built-in key or empty string to remove"}\n- {"type":"add_site_section","page":"about","label":"...","heading":"...","body":"...","imageUrl":"...","imageKey":"...","layout":"editorial-split"}\n- {"type":"delete_site_section","page":"about","sectionId":"...","imageOnly":true}\n- {"type":"add_media_asset","name":"...","url":"https://...","caption":"..."}\n- {"type":"delete_media_asset","target":"id, filename, name, or url"}\n- {"type":"update_business_contact","phone":"...","whatsappPhone":"...","email":"...","address":"..."}',
          snapshot,
        ].join("\n\n");

        const prior = data.history.slice(-14).map((m) => ({ role: m.role, content: m.text }));
        const promptWithAttachments = data.attachedImages.length
          ? `${data.message}\n\n[Uploaded Image URLs: ${data.attachedImages.map((i) => `${i.name} = ${i.url}`).join(", ")}]`
          : data.message;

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
            max_tokens: 1100,
            messages: [
              { role: "system", content: sysPrompt },
              ...prior,
              { role: "user", content: promptWithAttachments },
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
      // Deterministic authorized Admin Copilot fallback (supports Database, CMS Page Images & File Storage)
      const lower = data.message.toLowerCase();
      const firstAttachedUrl = data.attachedImages[0]?.url;
      const inlineUrlMatch = data.message.match(/https?:\/\/[^\s"'<>]+/i)?.[0];
      const targetImageUrl = firstAttachedUrl || inlineUrlMatch;

      const priceMatch = data.message.match(/set\s+(?:the\s+)?price\s+(?:of|for)\s+(.+?)\s+to\s+(\d+)/i);
      const stockMatch = data.message.match(/set\s+(?:the\s+)?stock\s+(?:of|for)\s+(.+?)\s+to\s+(\d+)/i);
      const addProdMatch = data.message.match(/^(?:add|create)\s+product\s+(.+?)\s+(\d+)(?:\s+in\s+(.+))?$/i);
      const delProdMatch = data.message.match(/^(?:delete|remove)\s+product\s+(.+)$/i);
      const delMediaMatch = data.message.match(/(?:delete|remove)\s+(?:the\s+)?(?:image|photo|media|file)\s+["']?([^"']+?)["']?(?:\s+from\s+(?:media|library|storage|gallery))?$/i);

      if (delMediaMatch && !/about|home|shop|menu|page/.test(lower)) {
        await executeCopilotActions([{ type: "delete_media_asset", target: delMediaMatch[1]!.trim() }]);
        replyText = executedOps.length
          ? `Done! ${executedOps.join(". ")}.`
          : `Could not find a matching media item for "${delMediaMatch[1]!.trim()}". Currently ${liveMedia.length} media assets and ${liveStorageFiles.length} storage files are listed.`;
      } else if (/(?:replace|change|update|set|add|remove|delete).*(?:image|photo|picture).*(?:about|home|shop|menu|contact|chef|creations|recipes|book|blog|collections)/i.test(lower) || /(?:about|home|shop|menu|contact|chef).*page.*(?:image|photo)/i.test(lower) || (targetImageUrl && /about|home|shop|menu|contact|page/.test(lower))) {
        const pg = normalizeCopilotPageKey(data.message);
        const isDelete = /\b(delete|remove|clear)\b/.test(lower);
        const sectionHint = /story/.test(lower)
          ? "story"
          : /quality/.test(lower)
            ? "quality"
            : /craft/.test(lower)
              ? "craft"
              : /founder|chef/.test(lower)
                ? "founder"
                : /team/.test(lower)
                  ? "team"
                  : "hero";

        if (isDelete) {
          await executeCopilotActions([
            { type: "delete_site_section", page: pg, sectionLabel: sectionHint, imageOnly: true },
          ]);
          replyText = executedOps.length
            ? `Done! ${executedOps.join(". ")} and published live.`
            : `No matching section image was found on the ${pg} page.`;
        } else if (targetImageUrl) {
          if (/\badd\b/.test(lower) && /section|new|gallery/.test(lower)) {
            await executeCopilotActions([
              {
                type: "add_site_section",
                page: pg,
                label: "Copilot Gallery Addition",
                heading: `New Showcase on ${pg.toUpperCase()}`,
                body: "Updated live via Winnie AI Copilot.",
                imageUrl: targetImageUrl,
              },
            ]);
          } else {
            await executeCopilotActions([
              {
                type: "update_site_page",
                page: pg,
                sectionLabel: sectionHint,
                imageUrl: targetImageUrl,
              },
            ]);
          }
          replyText = `Published! Updated image on the ${pg} page (${sectionHint}) cleanly.`;
        } else {
          // Match curated photo key if mentioned
          const matchedBuiltin = [...Object.values(bakeryPhotos), ...Object.values(photos)].find((p) =>
            lower.includes(p.key.toLowerCase()),
          );
          if (matchedBuiltin) {
            await executeCopilotActions([
              { type: "update_site_page", page: pg, sectionLabel: sectionHint, imageKey: matchedBuiltin.key },
            ]);
            replyText = `Published! Set ${pg} (${sectionHint}) image to curated photo "${matchedBuiltin.key}".`;
          } else {
            replyText = `To set or replace an image on the ${pg} page, please attach/upload an image using the button below or paste an image URL from your Media Library.`;
          }
        }
      } else if (priceMatch) {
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
            ...(targetImageUrl ? { image_url: targetImageUrl } : {}),
          },
        ]);
        replyText = `Product saved live in Supabase: ${executedOps.join(". ")}.`;
      } else if (delProdMatch) {
        await executeCopilotActions([{ type: "delete_product", target: delProdMatch[1]!.trim() }]);
        replyText = executedOps.length
          ? `Done: ${executedOps.join(". ")}.`
          : `No product matching "${delProdMatch[1]!.trim()}" was found.`;
      } else if (/\b(media|image|photo|storage|about)\b/.test(lower)) {
        const aboutImages = (workingSiteDoc.pages.about ?? [])
          .map((s) => `${s.label}: ${s.imageUrl || s.imageKey || "none"}`)
          .join("; ");
        replyText = `About page sections (${workingSiteDoc.pages.about?.length ?? 0}): ${aboutImages}. Media Library currently has ${liveMedia.length} assets and ${liveStorageFiles.length} storage files in bakery-media. Upload/attach any image below or tell me which section image to replace, add, or delete.`;
      } else if (/\b(summary|overview|report|orders|revenue|inventory|stock)\b/.test(lower)) {
        const rev = liveOrders.reduce((s, o) => s + (o.status !== "cancelled" ? o.total_rwf : 0), 0);
        const lowStock = liveProds.filter((p) => (p.stock_quantity ?? 0) <= 5).map((p) => p.name);
        replyText = `Live Operations Summary: ${liveProds.length} products active across ${liveCats.length} categories, ${liveOrders.length} recent orders totaling ${rev.toLocaleString()} RWF, and ${liveMedia.length} uploaded media assets.${lowStock.length ? ` Low stock alert: ${lowStock.join(", ")}.` : " All inventory levels look healthy."}`;
      } else {
        replyText = `Ready! You have ${liveProds.length} products, ${liveCats.length} categories, ${liveMedia.length} media assets, and all 12 CMS pages loaded. Instruct me directly to add/edit/delete products, manage Media Library & Storage files, or replace/add/delete images on any page (e.g. About, Home, Menu, Shop).`;
      }
    }

    // Persist any server-side CMS/Storage page updates cleanly to site_documents + checkpoints
    if (siteDocDirty) {
      const now = new Date().toISOString();
      const summary = siteChangeDescriptions.join(" · ") || "Winnie AI Copilot updated CMS site configuration";
      await context.supabase.from("site_documents" as never).upsert(
        {
          key: "main",
          draft_json: workingSiteDoc as unknown as Json,
          published_json: workingSiteDoc as unknown as Json,
          updated_by: context.userId,
          updated_at: now,
          published_at: now,
        } as never,
        { onConflict: "key" },
      );
      await context.supabase.from("site_checkpoints" as never).insert({
        target_page: "about",
        description: summary,
        actor_name: actorEmail,
        actor_type: "ai_agent",
        previous_state: previousSiteDoc as unknown as Json,
        next_state: workingSiteDoc as unknown as Json,
      } as never);
      await recordSystemCheckpoint(context.supabase, {
        actorId: context.userId,
        actorEmail,
        actorType: "ai_agent",
        module: "site_cms",
        action: "publish",
        targetTable: "site_documents",
        targetId: "main",
        summary,
        previousData: previousSiteDoc,
        nextData: workingSiteDoc,
      });
    }

    return {
      reply: replyText,
      executedOps,
      siteMutations,
      updatedSiteDocument: siteDocDirty ? workingSiteDoc : undefined,
      usedModel: apiKey ? model : "built-in-copilot",
    };
  });
