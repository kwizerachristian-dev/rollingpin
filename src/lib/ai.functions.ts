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

const publicChatSchema = z.object({
  message: z.string().trim().min(1).max(1200),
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
    let runtimeTemp = 0.4;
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
        const { data: prods } = await client
          .from("products")
          .select("slug, name, category, price_rwf")
          .eq("available", true)
          .order("sort_order")
          .limit(20);
        if (prods && prods.length > 0) {
          catalogSummary = prods
            .map((p) => `${p.name} (${p.category}, ${p.price_rwf} RWF, slug:${p.slug})`)
            .join("; ");
          productSlugs = prods.map((p) => p.slug);
        }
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
          "You are Winnie – Your Sales Assistant for The Rolling Pin Bakery in Kigali, Rwanda (Pickup: 785 KK 785 St, At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic; Official WhatsApp Orders: +250783354419; Phone: +250 787 333 729; Email: chefericnorman@gmail.com).",
        "Always reply in plain conversational sentences without markdown asterisks (**), bullet hashes (#), or walls of text. Keep replies warm, friendly, under 3 short sentences.",
        `Customer language: ${data.locale.toUpperCase()} (respond in English if EN, Kinyarwanda if RW, French if FR), display currency: ${data.currency}.`,
        "Online ordering is available 24/7 with freshly baked delivery across Kigali and easy custom cake ordering.",
        catalogSummary ? `Live available products: ${catalogSummary}.` : "",
      ]
        .filter(Boolean)
        .join(" ");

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
          temperature: runtimeTemp,
          max_tokens: 220,
          messages: [
            { role: "system", content: systemPrompt },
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
