import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { bakeryPhotos } from "@/assets/bakery";
import { photos } from "@/data/book";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  DEFAULT_COPILOT_MODEL,
  DEFAULT_SALES_MODEL,
  estimateTokensFromText,
  isReasoningModelId,
  MAX_ROTATED_API_KEYS,
  normalizeOpenRouterModelId,
} from "@/lib/ai-models";
import {
  applyTokenUsageToLedger,
  classifyOpenRouterFailure,
  parsePersonaEnvelope,
  parseStoredKeyPool,
  selectRotationCandidates,
  serializeKeyPool,
  serializePersonaEnvelope,
  toMaskedKeyPool,
  type MaskedApiKeySlot,
  type StoredApiKeySlot,
  type StoredPersonaEnvelope,
  type TokenUsageLedger,
} from "@/lib/ai-vault";
import { extractBakeryStoragePath } from "@/lib/commerce.functions";
import { recordSystemCheckpoint } from "@/lib/rollback.functions";
import {
  cloneSiteDocument,
  createDefaultAiSettings,
  mergeSiteDocumentWithDefaults,
  type PageKey,
  type PageSection,
  type SiteDocument,
} from "@/lib/site-config";

export type AiProviderId = "openrouter" | "openai" | "anthropic" | "gemini" | "github";

export interface MaskedAiProviderConfig {
  provider: AiProviderId;
  hasKey: boolean;
  maskedKey: string;
  model: string;
  copilotModel?: string | undefined;
  salesModel?: string | undefined;
  temperature: number;
  systemPersona: string;
  copilotPersona?: string | undefined;
  salesPersona?: string | undefined;
  keyPool?: MaskedApiKeySlot[] | undefined;
  tokenLedger?: TokenUsageLedger | undefined;
  autoSyncCatalog: boolean;
  active: boolean;
  updatedAt: string | null;
}

export interface GeneratedCopilotFile {
  name: string;
  mimeType: string;
  content: string;
}

export interface CopilotAttachedFile {
  name: string;
  mimeType: string;
  size: number;
  textContent?: string | undefined;
  url?: string | undefined;
}

interface OpenRouterRotationResult {
  ok: boolean;
  reply: string;
  usedModel: string;
  usedSlot: number;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  ledger: TokenUsageLedger;
  keyPool: StoredApiKeySlot[];
  error?: string | undefined;
}

async function callOpenRouterWithRotation(params: {
  client: import("@supabase/supabase-js").SupabaseClient<Database> | null;
  agent: "copilot" | "sales";
  pool: StoredApiKeySlot[];
  envelope: StoredPersonaEnvelope;
  envFallbackKey?: string | undefined;
  model: string;
  temperature: number;
  maxTokens: number;
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  referer?: string | undefined;
  title?: string | undefined;
  overrideKey?: string | undefined;
  userId?: string | undefined;
}): Promise<OpenRouterRotationResult> {
  const workingPool = params.pool.map((s) => ({ ...s }));
  const normalizedModel = normalizeOpenRouterModelId(
    params.model,
    params.agent === "copilot" ? DEFAULT_COPILOT_MODEL : DEFAULT_SALES_MODEL,
  );
  const candidates = params.overrideKey?.trim()
    ? [{ slot: 0, key: params.overrideKey.trim(), isEnvFallback: true }]
    : selectRotationCandidates(workingPool, params.envFallbackKey);

  if (candidates.length === 0) {
    return {
      ok: false,
      reply: "",
      usedModel: normalizedModel,
      usedSlot: 0,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      ledger: params.envelope.tokenLedger,
      keyPool: workingPool,
      error: "No active OpenRouter API keys found. Add at least one key in System → Winnie AI & Keys (or set OPENROUTER_API_KEY in Cloudflare Workers Secrets).",
    };
  }

  let poolDirty = false;
  let lastError = "OpenRouter request failed.";
  const modelToTry = normalizedModel;
  const maxTokensForCall = isReasoningModelId(modelToTry)
    ? Math.max(params.maxTokens, params.agent === "copilot" ? 4096 : 1600)
    : params.maxTokens;

  for (const candidate of candidates) {
    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${candidate.key}`,
          "Content-Type": "application/json",
          "HTTP-Referer": params.referer ?? "https://therollingpin.rw",
          "X-Title": params.title ?? "The Rolling Pin Bakery Atelier",
        },
        body: JSON.stringify({
          model: modelToTry,
          temperature: params.temperature,
          max_tokens: maxTokensForCall,
          ...(isReasoningModelId(modelToTry) ? { reasoning: { exclude: true } } : {}),
          messages: params.messages,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        lastError = `Slot ${candidate.slot || "ENV"} (${modelToTry}) HTTP ${response.status}: ${errBody.slice(0, 180)}`;
        const failStatus = classifyOpenRouterFailure(response.status, errBody);
        if (!candidate.isEnvFallback && failStatus) {
          const slotObj = workingPool[candidate.slot - 1];
          if (slotObj) {
            slotObj.status = failStatus;
            slotObj.lastError = lastError;
            slotObj.lastUsedAt = new Date().toISOString();
            poolDirty = true;
          }
          continue; // Rotate immediately to next key!
        }
        // If the model itself was rejected (400/404), do not burn through all 6 keys — bail out with clear error
        if (response.status === 400 || response.status === 404) {
          break;
        }
        continue;
      }

      const json = (await response.json()) as {
        choices?: Array<{
          message?: { content?: string | null; reasoning?: string | null };
          finish_reason?: string | null;
        }>;
        model?: string;
        error?: { message?: string };
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
        };
      };

      if (json.error?.message) {
        lastError = `Slot ${candidate.slot || "ENV"} (${modelToTry}): ${json.error.message}`;
        continue;
      }

      const rawContent = (json.choices?.[0]?.message?.content ?? "")
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .trim();

      if (!rawContent) {
        const finish = json.choices?.[0]?.finish_reason ?? "empty";
        lastError = `Slot ${candidate.slot || "ENV"} (${modelToTry}) returned empty text (finish_reason: ${finish}). Try increasing max tokens or selecting z-ai/glm-5.3-flash / openai/gpt-4o-mini.`;
        continue;
      }

      const estimatedPrompt = estimateTokensFromText(
        params.messages.map((m) => m.content).join("\n"),
      );
      const estimatedComp = estimateTokensFromText(rawContent);
      const promptTokens = Number(json.usage?.prompt_tokens ?? estimatedPrompt) || estimatedPrompt;
      const completionTokens =
        Number(json.usage?.completion_tokens ?? estimatedComp) || estimatedComp;
      const totalTokens =
        Number(json.usage?.total_tokens ?? promptTokens + completionTokens) ||
        promptTokens + completionTokens;

      if (!candidate.isEnvFallback) {
        const slotObj = workingPool[candidate.slot - 1];
        if (slotObj) {
          slotObj.status = "ready";
          slotObj.lastError = undefined;
          slotObj.requests += 1;
          slotObj.tokensUsed += totalTokens;
          slotObj.lastUsedAt = new Date().toISOString();
          poolDirty = true;
        }
      }

      const nextLedger = applyTokenUsageToLedger(params.envelope.tokenLedger, params.agent, {
        promptTokens,
        completionTokens,
        totalTokens,
      });

      const nextEnvelope: StoredPersonaEnvelope = {
        ...params.envelope,
        tokenLedger: nextLedger,
      };

      if (params.client && !params.overrideKey?.trim()) {
        try {
          const updatePayload: Record<string, unknown> = {
            system_persona: serializePersonaEnvelope(nextEnvelope),
            updated_at: new Date().toISOString(),
          };
          if (poolDirty) {
            updatePayload["api_key"] = serializeKeyPool(workingPool);
          }
          await params.client
            .from("ai_provider_configs" as never)
            .update(updatePayload as never)
            .eq("provider", "openrouter");
        } catch {
          // Non-fatal persistence miss (e.g. anonymous visitor without service role key)
        }
      }

      return {
        ok: true,
        reply: rawContent,
        usedModel: json.model ?? modelToTry,
        usedSlot: candidate.slot,
        usage: { promptTokens, completionTokens, totalTokens },
        ledger: nextLedger,
        keyPool: workingPool,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error contacting OpenRouter";
    }
  }

  // Persist exhausted/invalid flags even when every candidate failed
  if (params.client && poolDirty) {
    try {
      await params.client
        .from("ai_provider_configs" as never)
        .update({
          api_key: serializeKeyPool(workingPool),
          updated_at: new Date().toISOString(),
        } as never)
        .eq("provider", "openrouter");
    } catch {
      // Ignore non-fatal update error
    }
  }

  return {
    ok: false,
    reply: "",
    usedModel: modelToTry,
    usedSlot: 0,
    usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
    ledger: params.envelope.tokenLedger,
    keyPool: workingPool,
    error: lastError,
  };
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

function createSafeSupabaseClient(url: string, key: string, bearerToken?: string) {
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set("apikey", key);
        if (bearerToken) {
          headers.set("Authorization", `Bearer ${bearerToken}`);
        } else if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        return fetch(input, { ...init, headers });
      },
    },
  });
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
        configs: rows.map((row) => {
          if (row.provider === "openrouter") {
            const pool = parseStoredKeyPool(row.api_key);
            const maskedPool = toMaskedKeyPool(pool);
            const env = parsePersonaEnvelope(row.system_persona, row.model);
            const firstActive = maskedPool.find((k) => k.hasKey);
            return {
              provider: row.provider,
              hasKey: Boolean(firstActive),
              maskedKey: firstActive?.maskedKey ?? "",
              model: env.salesModel || row.model || DEFAULT_SALES_MODEL,
              salesModel: env.salesModel || row.model || DEFAULT_SALES_MODEL,
              copilotModel: env.copilotModel || DEFAULT_COPILOT_MODEL,
              temperature: Number(row.temperature ?? 0.4),
              systemPersona: env.salesPersona,
              salesPersona: env.salesPersona,
              copilotPersona: env.copilotPersona,
              keyPool: maskedPool,
              tokenLedger: env.tokenLedger,
              autoSyncCatalog: Boolean(row.auto_sync_catalog),
              active: Boolean(row.active),
              updatedAt: row.updated_at ?? null,
            };
          }
          return {
            provider: row.provider,
            hasKey: Boolean(row.api_key?.trim()),
            maskedKey: maskSecret(row.api_key ?? ""),
            model: row.model,
            temperature: Number(row.temperature ?? 0.4),
            systemPersona: row.system_persona ?? "",
            autoSyncCatalog: Boolean(row.auto_sync_catalog),
            active: Boolean(row.active),
            updatedAt: row.updated_at ?? null,
          };
        }),
      };
    } catch {
      return {
        vaultReady: false,
        envOpenRouterConfigured,
        configs: [] as MaskedAiProviderConfig[],
      };
    }
  });

const keySlotInputSchema = z.object({
  slot: z.number().int().min(1).max(MAX_ROTATED_API_KEYS),
  label: z.string().trim().max(60).optional(),
  apiKey: z.string().trim().max(300).optional(),
  clearKey: z.boolean().optional(),
  active: z.boolean().default(true),
});

const saveAiConfigSchema = z.object({
  provider: z.enum(["openrouter", "openai", "anthropic", "gemini", "github"]),
  apiKey: z.string().trim().max(300).optional(),
  keyPool: z.array(keySlotInputSchema).max(MAX_ROTATED_API_KEYS).optional(),
  model: z.string().trim().min(2).max(120),
  copilotModel: z.string().trim().min(2).max(120).optional(),
  salesModel: z.string().trim().min(2).max(120).optional(),
  temperature: z.number().min(0).max(1.5).default(0.4),
  systemPersona: z.string().trim().max(6000),
  copilotPersona: z.string().trim().max(8000).optional(),
  salesPersona: z.string().trim().max(6000).optional(),
  tokenBudget: z.number().int().min(10_000).max(500_000_000).optional(),
  autoSyncCatalog: z.boolean().default(true),
  active: z.boolean().default(true),
});

export const saveAdminAiProviderConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(saveAiConfigSchema)
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    let existingRawKey = "";
    let existingRawPersona = "";
    let existingModel = data.model;
    try {
      const prev = await context.supabase
        .from("ai_provider_configs" as never)
        .select("api_key, system_persona, model")
        .eq("provider", data.provider)
        .maybeSingle();
      const pRow = prev.data as { api_key?: string; system_persona?: string; model?: string } | null;
      existingRawKey = (pRow?.api_key ?? "").trim();
      existingRawPersona = (pRow?.system_persona ?? "").trim();
      if (pRow?.model) existingModel = pRow.model;
    } catch {
      // Ignore read miss
    }

    let nextRawKey = "";
    let nextRawPersona = data.systemPersona;
    let maskedPreview = "";

    if (data.provider === "openrouter") {
      const pool = parseStoredKeyPool(existingRawKey);
      if (data.keyPool && data.keyPool.length > 0) {
        for (const incoming of data.keyPool) {
          const slotIdx = incoming.slot - 1;
          const cur = pool[slotIdx];
          if (!cur) continue;
          const trimmedKey = incoming.apiKey?.trim() ?? "";
          const nextKey = incoming.clearKey ? "" : trimmedKey || cur.key;
          const changedKey = Boolean(trimmedKey && trimmedKey !== cur.key);
          pool[slotIdx] = {
            ...cur,
            label: incoming.label?.trim() || cur.label,
            key: nextKey,
            active: incoming.active,
            status: !nextKey ? "empty" : changedKey ? "ready" : cur.status === "empty" ? "ready" : cur.status,
            lastError: changedKey || incoming.clearKey ? undefined : cur.lastError,
          };
        }
      } else if (data.apiKey?.trim()) {
        pool[0] = {
          ...pool[0]!,
          key: data.apiKey.trim(),
          active: true,
          status: "ready",
          lastError: undefined,
        };
      }
      nextRawKey = serializeKeyPool(pool);
      const firstActive = pool.find((k) => k.key.trim());
      maskedPreview = firstActive ? maskSecret(firstActive.key) : "";

      const prevEnv = parsePersonaEnvelope(existingRawPersona, existingModel);
      const nextEnv: StoredPersonaEnvelope = {
        v: 2,
        salesPersona: data.salesPersona?.trim() || data.systemPersona.trim() || prevEnv.salesPersona,
        copilotPersona: data.copilotPersona?.trim() || prevEnv.copilotPersona,
        salesModel: data.salesModel?.trim() || data.model.trim() || DEFAULT_SALES_MODEL,
        copilotModel: data.copilotModel?.trim() || prevEnv.copilotModel || DEFAULT_COPILOT_MODEL,
        tokenLedger: {
          ...prevEnv.tokenLedger,
          tokenBudget: data.tokenBudget ?? prevEnv.tokenLedger.tokenBudget,
        },
      };
      nextRawPersona = serializePersonaEnvelope(nextEnv);
    } else {
      nextRawKey = data.apiKey && data.apiKey.trim() ? data.apiKey.trim() : existingRawKey;
      maskedPreview = maskSecret(nextRawKey);
    }

    const { error } = await context.supabase
      .from("ai_provider_configs" as never)
      .upsert(
        {
          provider: data.provider,
          api_key: nextRawKey,
          model: data.salesModel?.trim() || data.model,
          temperature: data.temperature,
          system_persona: nextRawPersona,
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
    return { ok: true as const, maskedKey: maskedPreview };
  });

export const resetOpenRouterKeyHealth = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const prev = await context.supabase
      .from("ai_provider_configs" as never)
      .select("api_key")
      .eq("provider", "openrouter")
      .maybeSingle();
    const rawKey = ((prev.data as { api_key?: string } | null)?.api_key ?? "").trim();
    const pool = parseStoredKeyPool(rawKey).map((s) => ({
      ...s,
      status: s.key.trim() ? ("ready" as const) : ("empty" as const),
      lastError: undefined,
    }));
    const { error } = await context.supabase
      .from("ai_provider_configs" as never)
      .update({ api_key: serializeKeyPool(pool), updated_at: new Date().toISOString() } as never)
      .eq("provider", "openrouter");
    if (error) throw new Error(error.message);
    return { ok: true as const, keyPool: toMaskedKeyPool(pool) };
  });

export const testAdminAiConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      prompt: z.string().trim().min(2).max(600),
      overrideKey: z.string().trim().max(300).optional(),
      model: z.string().trim().max(120).optional(),
      temperature: z.number().min(0).max(1.5).optional(),
      systemPersona: z.string().trim().max(6000).optional(),
      agent: z.enum(["sales", "copilot"]).optional().default("sales"),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    let rawKey = "";
    let rawModel = DEFAULT_SALES_MODEL;
    let rawPersona = "";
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
        rawKey = row.api_key ?? "";
        if (row.model) rawModel = row.model;
        if (row.system_persona) rawPersona = row.system_persona;
        if (typeof row.temperature === "number") storedTemp = Number(row.temperature);
      }
    } catch {
      // Fall back to env key
    }

    const pool = parseStoredKeyPool(rawKey);
    const envelope = parsePersonaEnvelope(rawPersona, rawModel);
    const model =
      data.model?.trim() ||
      (data.agent === "copilot" ? envelope.copilotModel : envelope.salesModel);
    const persona =
      data.systemPersona?.trim() ||
      (data.agent === "copilot" ? envelope.copilotPersona : envelope.salesPersona);
    const temperature = data.temperature ?? storedTemp;

    const start = Date.now();
    const rot = await callOpenRouterWithRotation({
      client: context.supabase,
      agent: data.agent,
      pool,
      envelope,
      envFallbackKey: process.env["OPENROUTER_API_KEY"],
      model,
      temperature,
      maxTokens: 1000,
      messages: [
        { role: "system", content: persona },
        { role: "user", content: data.prompt },
      ],
      overrideKey: data.overrideKey,
      userId: context.userId,
    });

    if (!rot.ok) {
      throw new Error(rot.error || "OpenRouter connection test failed across all active keys.");
    }

    return {
      ok: true as const,
      model: rot.usedModel,
      usedSlot: rot.usedSlot,
      usage: rot.usage,
      latencyMs: Date.now() - start,
      reply: stripMarkdownClutter(rot.reply || "Connected successfully."),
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

    let rawKey = "";
    let rawModel = process.env["OPENROUTER_MODEL"] || DEFAULT_SALES_MODEL;
    let rawPersona = "";
    let runtimeTemp = 0.25;
    let vaultClientRef: import("@supabase/supabase-js").SupabaseClient<Database> | null = null;

    // Load saved OpenRouter 6-key pool, sales model, temperature & persona server-side when possible
    if (url && (serviceRoleKey || (key && data.authToken))) {
      try {
        const authKey = serviceRoleKey || key;
        const vaultClient = createSafeSupabaseClient(
          url,
          authKey,
          serviceRoleKey ? undefined : data.authToken,
        );
        vaultClientRef = vaultClient;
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
        if (row && row.active !== false) {
          rawKey = row.api_key ?? "";
          if (row.model?.trim()) rawModel = row.model.trim();
          if (typeof row.temperature === "number") runtimeTemp = Number(row.temperature);
          if (row.system_persona?.trim()) rawPersona = row.system_persona.trim();
        }
      } catch {
        // Proceed with env configuration cleanly
      }
    }

    const pool = parseStoredKeyPool(rawKey);
    const envelope = parsePersonaEnvelope(rawPersona, rawModel);
    const runtimeModel = normalizeOpenRouterModelId(
      envelope.salesModel || rawModel,
      DEFAULT_SALES_MODEL,
    );
    const runtimePersona = envelope.salesPersona;

    let catalogSummary = "";
    let productSlugs: string[] = [];
    if (url && key) {
      try {
        const client = createSafeSupabaseClient(url, key);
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

    if (selectRotationCandidates(pool, process.env["OPENROUTER_API_KEY"]).length === 0) {
      return {
        usedLiveModel: false as const,
        reply: "",
        matchedSlugs: [] as string[],
        diagnostic:
          !serviceRoleKey && !data.authToken
            ? "Public sales agent needs OPENROUTER_API_KEY or SUPABASE_SERVICE_ROLE_KEY in Cloudflare Workers Secrets so anonymous visitors can reach OpenRouter."
            : "No active OpenRouter API key available in vault.",
      };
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

      const rot = await callOpenRouterWithRotation({
        client: vaultClientRef,
        agent: "sales",
        pool,
        envelope,
        envFallbackKey: process.env["OPENROUTER_API_KEY"],
        model: runtimeModel,
        temperature: Math.min(runtimeTemp, 0.35),
        maxTokens: 750,
        messages: [
          { role: "system", content: systemPrompt },
          ...priorMessages,
          { role: "user", content: data.message },
        ],
        referer: "https://therollingpin.rw",
        title: "The Rolling Pin Bakery — Winnie Sales Assistant",
      });

      if (!rot.ok) {
        return {
          usedLiveModel: false as const,
          reply: "",
          matchedSlugs: [] as string[],
          diagnostic: rot.error || "OpenRouter request failed.",
        };
      }

      const cleanReply = stripMarkdownClutter(rot.reply);
      const lowerMsg = `${data.message} ${cleanReply}`.toLowerCase();
      const matched = productSlugs.filter((slug) =>
        lowerMsg.includes(slug.replace(/-/g, " ")) ||
        lowerMsg.includes(slug.split("-")[0] ?? ""),
      );

      return {
        usedLiveModel: true as const,
        reply: cleanReply,
        matchedSlugs: matched.slice(0, 4),
        diagnostic: undefined,
      };
    } catch (err) {
      return {
        usedLiveModel: false as const,
        reply: "",
        matchedSlugs: [] as string[],
        diagnostic: err instanceof Error ? err.message : "OpenRouter request threw an error.",
      };
    }
  });

/* ============================================================================
 * DEDICATED ADMIN WINNIE AI COPILOT (Full Authorized CRUD + Saved Threads)
 * ========================================================================== */

export interface CopilotPendingPlan {
  summary: string;
  hasGitCommit: boolean;
  actionsJson: string;
  items: string[];
}

export interface CopilotThreadMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  executedOps?: string[] | undefined;
  pendingPlan?: CopilotPendingPlan | undefined;
  planStatus?: "pending" | "confirmed" | "cancelled" | undefined;
  generatedFiles?: GeneratedCopilotFile[] | undefined;
  tokenInfo?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    usedSlot?: number | undefined;
    model?: string | undefined;
  } | undefined;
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
            pendingPlan: z
              .object({
                summary: z.string(),
                hasGitCommit: z.boolean(),
                actionsJson: z.string(),
                items: z.array(z.string()),
              })
              .optional(),
            planStatus: z.enum(["pending", "confirmed", "cancelled"]).optional(),
            generatedFiles: z
              .array(z.object({ name: z.string(), mimeType: z.string(), content: z.string() }))
              .optional(),
            tokenInfo: z
              .object({
                promptTokens: z.number(),
                completionTokens: z.number(),
                totalTokens: z.number(),
                usedSlot: z.number().optional(),
                model: z.string().optional(),
              })
              .optional(),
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
    }
  | {
      type: "set_page_visibility";
      page: string;
      visible: boolean;
    }
  | {
      type: "update_admin_panel";
      suiteTitle?: string;
      announcementBanner?: string;
      hideModule?: string;
      showModule?: string;
      renameModuleId?: string;
      renameModuleLabel?: string;
      addSectionTitle?: string;
      addSectionDescription?: string;
      addSectionTarget?: string;
      addSectionBadge?: string;
      removeSectionTitle?: string;
    }
  | {
      type: "github_commit_to_main";
      path: string;
      content: string;
      commitMessage: string;
    };

const GITHUB_REPO = "kwizerachristian-dev/rollingpin";

async function resolveGithubToken(supabase: SupabaseAuthContext["supabase"]): Promise<string> {
  const envTok = process.env["GITHUB_TOKEN"] || process.env["GITHUB_PAT"] || "";
  if (envTok.trim()) return envTok.trim();
  try {
    const res = await supabase
      .from("ai_provider_configs" as never)
      .select("api_key")
      .eq("provider", "github")
      .maybeSingle();
    return ((res.data as { api_key?: string } | null)?.api_key ?? "").trim();
  } catch {
    return "";
  }
}

async function fetchGithubRepoFile(token: string, filePath: string): Promise<string | null> {
  if (!token) return null;
  try {
    const cleanPath = filePath.replace(/^\/+/, "");
    const resp = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${cleanPath}?ref=main`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "RollingPin-Winnie-Copilot",
      },
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as { content?: string; encoding?: string };
    if (json.content && json.encoding === "base64") {
      return Buffer.from(json.content.replace(/\n/g, ""), "base64").toString("utf8");
    }
    return null;
  } catch {
    return null;
  }
}

function describeCopilotAction(act: ParsedCopilotAction): string {
  switch (act.type) {
    case "create_product":
      return `Create/upsert product "${act.name}" (${act.price_rwf} RWF in ${act.category || "Pastries & Treats"})`;
    case "update_product":
      return `Update product "${act.target}"`;
    case "update_product_image":
      return `Update image for product "${act.target}"`;
    case "delete_product":
      return `Delete or archive product "${act.target}"`;
    case "update_order_status":
      return `Update order "${act.orderRef}" (${act.status || act.payment_status || "status"})`;
    case "update_category":
      return `Update category "${act.target}"`;
    case "create_promotion":
      return `Create promotion "${act.title}" (-${act.discount_percent}%)`;
    case "update_site_page":
      return `Update ${act.page} page${act.imageUrl !== undefined || act.imageKey !== undefined ? " (image & copy)" : ""}`;
    case "add_site_section":
      return `Add new section "${act.heading}" to ${act.page} page`;
    case "delete_site_section":
      return `${act.imageOnly ? "Remove image from" : "Delete section on"} ${act.page} page`;
    case "add_media_asset":
      return `Add image "${act.name}" to Media Library`;
    case "delete_media_asset":
      return `Delete media & storage asset "${act.target}"`;
    case "update_business_contact":
      return "Update business contact & pickup settings";
    case "set_page_visibility":
      return `${act.visible ? "Publish live" : "Unpublish & hide"} "${act.page}" page from frontend`;
    case "update_admin_panel":
      return act.addSectionTitle
        ? `Add Admin Panel section "${act.addSectionTitle}" (${act.addSectionTarget || "settings"})`
        : "Update Admin Panel structure & settings";
    case "github_commit_to_main":
      return `Commit to GitHub main (${act.path}): ${act.commitMessage}`;
  }
}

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

async function loadCopilotOperationalState(context: SupabaseAuthContext) {
  const [prodsRes, catsRes, ordersRes, enqRes, promosRes, mediaRes, siteDocRes, storageListRes, githubToken] =
    await Promise.all([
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
      resolveGithubToken(context.supabase),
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

  return {
    liveProds,
    liveCats,
    liveOrders,
    enquiries: (enqRes.data ?? []) as Array<{ name: string; subject: string; status: string }>,
    promos: (promosRes.data ?? []) as Array<{ title: string; code?: string; active: boolean }>,
    liveMedia,
    liveStorageFiles,
    workingSiteDoc,
    githubToken,
  };
}

async function runCopilotActionBatch(
  context: SupabaseAuthContext,
  actorEmail: string,
  actions: ParsedCopilotAction[],
) {
  const { liveProds, liveCats, liveOrders, liveMedia, liveStorageFiles, workingSiteDoc, githubToken } =
    await loadCopilotOperationalState(context);
  const previousSiteDoc: SiteDocument = cloneSiteDocument(workingSiteDoc);
  let siteDocDirty = false;
  const siteChangeDescriptions: string[] = [];
  const executedOps: string[] = [];
  const siteMutations: CopilotSiteMutation[] = [];
  const commitUrls: string[] = [];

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
        const builtin = [...Object.values(bakeryPhotos), ...Object.values(photos)].find(
          (p) => p.key.toLowerCase() === tLower || p.caption.toLowerCase().includes(tLower) || p.src === act.target,
        );
        if (builtin) {
          workingSiteDoc.hiddenMediaUrls = Array.from(new Set([...(workingSiteDoc.hiddenMediaUrls ?? []), builtin.src]));
          workingSiteDoc.mediaLibrary = workingSiteDoc.mediaLibrary.filter((m) => m.url !== builtin.src);
          siteDocDirty = true;
          siteChangeDescriptions.push(`Winnie Copilot removed built-in media "${builtin.key}" from gallery`);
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
        siteChangeDescriptions.push(`Updated ${pg} -> "${targetSection.label}"`);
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
      siteChangeDescriptions.push(`Added new section "${newSec.label}" on ${pg} page`);
      executedOps.push(`Added section "${newSec.label}" on ${pg} page`);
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
    } else if (act.type === "set_page_visibility" && act.page) {
      const pgKey = act.page.toLowerCase().replace(/^\/+/, "").trim() || "about";
      workingSiteDoc.pageStates = workingSiteDoc.pageStates ?? {};
      workingSiteDoc.pageStates[pgKey] = {
        visible: Boolean(act.visible),
        published: Boolean(act.visible),
        updatedAt: new Date().toISOString(),
      };
      siteDocDirty = true;
      const msg = `${act.visible ? "Published live" : "Unpublished & hid"} page "${pgKey}"`;
      siteChangeDescriptions.push(msg);
      executedOps.push(msg);
    } else if (act.type === "update_admin_panel") {
      workingSiteDoc.adminPanelConfig = workingSiteDoc.adminPanelConfig ?? {
        suiteTitle: "Admin Suite",
        announcementBanner: "",
        hiddenModules: [],
        moduleLabels: {},
        customSections: [],
      };
      const cfg = workingSiteDoc.adminPanelConfig;
      if (act.suiteTitle !== undefined) cfg.suiteTitle = act.suiteTitle;
      if (act.announcementBanner !== undefined) cfg.announcementBanner = act.announcementBanner;
      if (act.hideModule) {
        cfg.hiddenModules = Array.from(new Set([...cfg.hiddenModules, act.hideModule]));
      }
      if (act.showModule) {
        cfg.hiddenModules = cfg.hiddenModules.filter((m) => m !== act.showModule);
      }
      if (act.renameModuleId && act.renameModuleLabel) {
        cfg.moduleLabels = { ...cfg.moduleLabels, [act.renameModuleId]: act.renameModuleLabel };
      }
      if (act.addSectionTitle) {
        cfg.customSections.push({
          id: `adm-cp-${Date.now()}`,
          title: act.addSectionTitle,
          description: act.addSectionDescription || "Added via Winnie AI Copilot",
          targetModule: act.addSectionTarget || "settings",
          badge: act.addSectionBadge || "Winnie Tool",
          items: [],
          visible: true,
        });
      }
      if (act.removeSectionTitle) {
        const rem = act.removeSectionTitle.toLowerCase();
        cfg.customSections = cfg.customSections.filter((s) => !s.title.toLowerCase().includes(rem));
      }
      siteDocDirty = true;
      siteChangeDescriptions.push("Modified Admin Panel settings & structure");
      executedOps.push(
        act.addSectionTitle
          ? `Added Admin Panel section "${act.addSectionTitle}"`
          : "Updated Admin Panel settings & structure",
      );
    } else if (act.type === "github_commit_to_main" && act.path && act.content) {
      if (!githubToken) {
        throw new Error(
          `Cannot commit ${act.path} to main: add a GitHub PAT (repo scope) in Admin -> Winnie AI & Keys (provider: GitHub Repo Token) or server env GITHUB_TOKEN first.`,
        );
      }
      const cleanPath = act.path.replace(/^\/+/, "");
      const getResp = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${cleanPath}?ref=main`, {
        headers: {
          Authorization: `Bearer ${githubToken}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "RollingPin-Winnie-Copilot",
        },
      });
      const existingSha = getResp.ok
        ? ((await getResp.json()) as { sha?: string }).sha
        : undefined;
      const putResp = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/contents/${cleanPath}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${githubToken}`,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
          "User-Agent": "RollingPin-Winnie-Copilot",
        },
        body: JSON.stringify({
          message: act.commitMessage || `chore(copilot): update ${cleanPath}`,
          content: Buffer.from(act.content, "utf8").toString("base64"),
          branch: "main",
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });
      if (!putResp.ok) {
        const errBody = await putResp.text().catch(() => "");
        throw new Error(`GitHub main commit failed (${putResp.status}): ${errBody.slice(0, 180)}`);
      }
      const commitRes = (await putResp.json()) as { commit?: { sha?: string; html_url?: string } };
      const sha = commitRes.commit?.sha?.slice(0, 7) || "main";
      if (commitRes.commit?.html_url) commitUrls.push(commitRes.commit.html_url);
      executedOps.push(`Committed ${cleanPath} to main (${sha})`);
      await recordSystemCheckpoint(context.supabase, {
        actorId: context.userId,
        actorEmail,
        actorType: "ai_agent",
        module: "copilot",
        action: "publish",
        targetTable: "github_main",
        targetId: cleanPath,
        summary: `GitHub main commit (${sha}): ${act.commitMessage}`,
        previousData: { sha: existingSha ?? null, path: cleanPath },
        nextData: { sha, path: cleanPath, url: commitRes.commit?.html_url ?? null },
      });
    }
  }

  if (siteDocDirty) {
    const now = new Date().toISOString();
    const summary = siteChangeDescriptions.join(" · ") || "Winnie AI Copilot updated CMS & Admin structure";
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
      target_page: "all",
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
    executedOps,
    siteMutations,
    updatedSiteDocument: siteDocDirty ? workingSiteDoc : undefined,
    commitUrls,
  };
}

export const confirmCopilotPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ actionsJson: z.string().min(2).max(120_000) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const adminUser = await context.supabase.auth.getUser();
    const actorEmail = adminUser.data.user?.email || "administrator";
    let parsed: ParsedCopilotAction[] = [];
    try {
      const raw = JSON.parse(data.actionsJson);
      if (Array.isArray(raw)) parsed = raw as ParsedCopilotAction[];
    } catch {
      throw new Error("Invalid pending task payload.");
    }
    if (parsed.length === 0) {
      throw new Error("No actions to execute.");
    }
    return runCopilotActionBatch(context, actorEmail, parsed);
  });

export const winnieAdminCopilotChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      message: z.string().trim().min(1).max(6000),
      history: z.array(historyMessageSchema).max(20).optional().default([]),
      attachedImages: z
        .array(z.object({ name: z.string(), url: z.string() }))
        .max(6)
        .optional()
        .default([]),
      attachedFiles: z
        .array(
          z.object({
            name: z.string(),
            mimeType: z.string().default("text/plain"),
            size: z.number().default(0),
            textContent: z.string().max(40_000).optional(),
            url: z.string().optional(),
          }),
        )
        .max(6)
        .optional()
        .default([]),
    }),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const adminUser = await context.supabase.auth.getUser();
    const actorEmail = adminUser.data.user?.email || "administrator";

    let rawKey = "";
    let rawModel = DEFAULT_SALES_MODEL;
    let rawPersona = "";
    let temp = 0.25;

    try {
      const cfgRes = await context.supabase
        .from("ai_provider_configs" as never)
        .select("api_key, model, temperature, system_persona")
        .eq("provider", "openrouter")
        .maybeSingle();
      const cfg = cfgRes.data as {
        api_key?: string;
        model?: string;
        temperature?: number;
        system_persona?: string;
      } | null;
      if (cfg) {
        rawKey = cfg.api_key ?? "";
        if (cfg.model?.trim()) rawModel = cfg.model.trim();
        if (cfg.system_persona?.trim()) rawPersona = cfg.system_persona.trim();
        if (typeof cfg.temperature === "number") temp = Math.min(Number(cfg.temperature), 0.45);
      }
    } catch {
      // Fallback to env cleanly
    }

    const pool = parseStoredKeyPool(rawKey);
    const envelope = parsePersonaEnvelope(rawPersona, rawModel);

    const { liveProds, liveCats, liveOrders, enquiries, promos, liveMedia, liveStorageFiles, workingSiteDoc, githubToken } =
      await loadCopilotOperationalState(context);

    const aiSettings = workingSiteDoc.aiSettings ?? createDefaultAiSettings();
    const model = normalizeOpenRouterModelId(
      aiSettings.copilotModel?.trim() || envelope.copilotModel,
      DEFAULT_COPILOT_MODEL,
    );
    const masterPersona =
      aiSettings.copilotPersona?.trim() || envelope.copilotPersona;
    const turboMode = Boolean(aiSettings.turboMode);
    const autonomousMode = Boolean(aiSettings.autonomousMode);

    if (!aiSettings.copilotEnabled) {
      return {
        reply: "Winnie Super AI Copilot is currently disabled in Settings -> AI Configuration & Roles. Enable it there to continue.",
        pendingPlan: undefined,
        usedModel: "disabled",
        aiError: undefined,
        aiStatus: "disabled" as const,
        generatedFiles: [] as GeneratedCopilotFile[],
        tokenInfo: undefined,
        autoExecuted: false,
        executedOps: [] as string[],
        updatedSiteDocument: undefined,
        mode: "disabled" as const,
      };
    }

    // Optional read-only source file lookup when the admin asks to inspect a repo file
    const filePathMatch = data.message.match(/(?:src\/[A-Za-z0-9_.\-/]+\.(?:ts|tsx|css|sql|json|md)|supabase\/[A-Za-z0-9_.\-/]+\.sql)/);
    let inspectedFileSnippet = "";
    if (filePathMatch?.[0] && githubToken) {
      const content = await fetchGithubRepoFile(githubToken, filePathMatch[0]);
      if (content) {
        inspectedFileSnippet = `REPO FILE (${filePathMatch[0]}):\n${content.slice(0, 8000)}`;
      }
    }

    const attachedImageContext = data.attachedImages.length
      ? `ATTACHED IMAGES UPLOADED IN THIS MESSAGE:\n${data.attachedImages.map((img) => `- ${img.name}: ${img.url}`).join("\n")}`
      : "";

    const attachedFileContext = data.attachedFiles.length
      ? `ATTACHED DOCUMENTS / FILES (${data.attachedFiles.length}):\n${data.attachedFiles
          .map(
            (f) =>
              `--- FILE: ${f.name} (${f.mimeType}, ${f.size} bytes)${f.url ? ` url=${f.url}` : ""} ---\n${f.textContent ? f.textContent.slice(0, 12_000) : "[Binary document uploaded to Storage]"}`,
          )
          .join("\n\n")}`
      : "";

    let replyText = "";
    let stagedActions: ParsedCopilotAction[] = [];
    const generatedFiles: GeneratedCopilotFile[] = [];
    let tokenInfo: CopilotThreadMessage["tokenInfo"] = undefined;
    let usedModel = "built-in-copilot";
    let aiError: string | undefined = undefined;
    let aiStatus: "live" | "fallback" | "error" = "fallback";

    const hasOpenRouterCandidates =
      selectRotationCandidates(pool, process.env["OPENROUTER_API_KEY"]).length > 0;

    if (!hasOpenRouterCandidates) {
      aiError = "No active OpenRouter API key found in System → Winnie AI & Keys (or all saved keys are disabled/exhausted).";
      aiStatus = "error";
    }

    if (hasOpenRouterCandidates) {
      try {
        const cmsSummary = (Object.keys(workingSiteDoc.pages) as PageKey[])
          .map((pg) => {
            const secs = workingSiteDoc.pages[pg] ?? [];
            const vis = workingSiteDoc.pageStates?.[pg];
            return `${pg} (visible:${vis?.visible ?? pg !== "about"}): [${secs
              .map(
                (s) =>
                  `${s.id}(label:"${s.label}", heading:"${s.heading}", image:${s.imageUrl || s.imageKey || "none"}, visible:${s.visible})`,
              )
              .join(" | ")}]`;
          })
          .join("\n");

        const perms = aiSettings.permissions;
        const allowedList = [
          perms.cmsPages ? "CMS Pages" : null,
          perms.databaseCrud ? "Database CRUD" : null,
          perms.mediaStorage ? "Media/Storage" : null,
          perms.adminPanelStructure ? "Admin Panel Structure" : null,
          perms.githubMainCommits ? "GitHub main Commits" : null,
          perms.documentProcessing ? "Document/File Processing" : null,
        ].filter(Boolean);

        const modeInstruction = turboMode
          ? "EXECUTION MODE: TURBO. Every <ACTIONS> entry you emit executes IMMEDIATELY with zero confirmation gates. Be accurate, understand the admin's real intent deeply, and emit the exact actions needed."
          : autonomousMode
            ? "EXECUTION MODE: AUTONOMOUS. Non-destructive store/CMS/DB/media actions execute automatically; GitHub commits surface a single blue confirm button."
            : "EXECUTION MODE: REVIEW. Describe your action briefly and emit <ACTIONS>[...]</ACTIONS> so the Admin sees a sleek blue Confirm button to run it in one click.";

        const snapshot = [
          `LIVE STORE, CMS, ADMIN PANEL & STORAGE SNAPSHOT (Authorized Admin Session — NEVER ask admin to log in):`,
          `ACTIVE PERMISSIONS: ${allowedList.join(", ") || "Read-only"}`,
          modeInstruction,
          attachedImageContext,
          attachedFileContext,
          inspectedFileSnippet,
          `GitHub Repo (${GITHUB_REPO} main): ${githubToken ? "Connected (PAT ready)" : "Not configured (add GitHub Repo Token in Winnie AI & Keys)"}`,
          `Admin Panel Structure: title="${workingSiteDoc.adminPanelConfig?.suiteTitle ?? "Admin Suite"}", announcement="${workingSiteDoc.adminPanelConfig?.announcementBanner ?? ""}", hiddenModules=[${(workingSiteDoc.adminPanelConfig?.hiddenModules ?? []).join(", ")}], customSections=${(workingSiteDoc.adminPanelConfig?.customSections ?? []).map((s) => `${s.title}(@${s.targetModule})`).join("; ") || "None"}`,
          `Products (${liveProds.length}): ${liveProds.map((p) => `${p.name} [${p.category}, ${p.price_rwf} RWF, stock:${p.stock_quantity ?? 0}, img:${p.image_url || p.image_key || "none"}]`).join("; ")}`,
          `Categories: ${liveCats.map((c) => `${c.name} (slug:${c.slug}, visible:${c.visible})`).join(", ")}`,
          `Recent Orders (${liveOrders.length}): ${liveOrders.slice(0, 10).map((o) => `${o.order_reference || o.id.slice(0, 8)} (${o.status}/${o.payment_status ?? "pending"}, ${o.total_rwf} RWF, ${o.customer_name ?? "Guest"})`).join("; ")}`,
          `CMS Pages & Visibility:\n${cmsSummary}`,
          `Media Library (${liveMedia.length}): ${liveMedia.slice(0, 25).map((m) => `${m.name} (${m.url})`).join("; ") || "Empty"}`,
          `Storage "bakery-media" (${liveStorageFiles.length}): ${liveStorageFiles.slice(0, 25).map((f) => `${f.name} [${f.storagePath}] -> ${f.publicUrl}`).join("; ") || "Empty"}`,
          `Curated Photo Keys: ${Object.values(bakeryPhotos).map((p) => p.key).join(", ")}, ${Object.values(photos).map((p) => p.key).join(", ")}`,
          `Enquiries: ${enquiries.slice(0, 8).map((e) => `${e.name}: ${e.subject} [${e.status}]`).join("; ")}`,
          `Promotions: ${promos.map((p) => `${p.title} (${p.code || "no-code"}, active:${p.active})`).join("; ")}`,
        ]
          .filter(Boolean)
          .join("\n");

        const sysPrompt = [
          masterPersona,
          "STRICT ANTI-HALLUCINATION & ZERO FALSE-SUCCESS CONTRACT: NEVER invent database tables, columns, routes, products, prices, or API results. Inspect the real LIVE SNAPSHOT below before stating any fact. NEVER claim an action succeeded unless it actually executed and returned verified confirmation. If something cannot be verified, state clearly what is unverified or failed.",
          "KIGALI DELIVERY ZONES: Always use the exact 34-row Kigali price list (Zone 1: Gikondo 1,000, Sonatube/Kicukiro Centre 1,500, Nyamirambo/Kimisagara/Rwezamenyo/Muhima/Gitega 2,000; Zone 2: Remera/Niboye/Kagarama/Gatenga/Kacyiru/Kimironko/Kibagabaga/Gisozi/Nyarutarama 2,000–2,500; Zone 3: Kanombe/Gahanga/Kabeza/Nyarugunga/Kinyinya/Gatsata/Jabana 2,000–2,500; Zone 4: Masaka/Kabuga/Ndera/Rusororo/Bumbogo/Jali/Kanyinya/Nduba/Rutunga/Mageragere 3,000–3,500). Wedding cakes require custom delivery quotations.",
          "You can process attached documents/files (CSV, JSON, SQL, MD, TXT, code, PDFs) and generate downloadable files by emitting <FILE name=\"report.csv\" mime=\"text/csv\">...content...</FILE>.",
          "Infer the admin's real intent even from short or casual prompts and act decisively without unnecessary questions.",
          'Supported <ACTIONS> schemas:\n- {"type":"set_page_visibility","page":"about|menu|shop|bespoke|atelier|...","visible":false}\n- {"type":"update_admin_panel","suiteTitle":"...","announcementBanner":"...","hideModule":"...","showModule":"...","renameModuleId":"...","renameModuleLabel":"...","addSectionTitle":"...","addSectionDescription":"...","addSectionTarget":"settings|dashboard|all","addSectionBadge":"...","removeSectionTitle":"..."}\n- {"type":"github_commit_to_main","path":"src/...","content":"full updated file content","commitMessage":"..."}\n- {"type":"create_product","name":"...","price_rwf":1500,"category":"...","description":"...","stock_quantity":20,"image_url":"..."}\n- {"type":"update_product","target":"...","price_rwf":1500,"stock_quantity":20,"image_url":"..."}\n- {"type":"update_product_image","target":"...","image_url":"...","image_key":"..."}\n- {"type":"delete_product","target":"..."}\n- {"type":"update_order_status","orderRef":"TRP-...","status":"confirmed","payment_status":"paid"}\n- {"type":"update_category","target":"...","name":"...","description":"...","visible":true,"image_url":"..."}\n- {"type":"create_promotion","title":"...","code":"...","discount_percent":15,"placement":"homepage_promo"}\n- {"type":"update_site_page","page":"...","sectionId":"...","sectionLabel":"...","heading":"...","eyebrow":"...","body":"...","imageUrl":"...","imageKey":"..."}\n- {"type":"add_site_section","page":"...","label":"...","heading":"...","body":"...","imageUrl":"...","imageKey":"...","layout":"editorial-split"}\n- {"type":"delete_site_section","page":"...","sectionId":"...","imageOnly":true}\n- {"type":"add_media_asset","name":"...","url":"...","caption":"..."}\n- {"type":"delete_media_asset","target":"..."}\n- {"type":"update_business_contact","phone":"...","whatsappPhone":"...","email":"...","address":"..."}',
          snapshot,
        ].join("\n\n");

        const prior = data.history.slice(-14).map((m) => ({ role: m.role, content: m.text }));
        const promptParts = [data.message];
        if (data.attachedImages.length) {
          promptParts.push(
            `[Uploaded Image URLs: ${data.attachedImages.map((i) => `${i.name} = ${i.url}`).join(", ")}]`,
          );
        }
        if (data.attachedFiles.length) {
          promptParts.push(
            `[Attached Files: ${data.attachedFiles.map((f) => f.name).join(", ")} — contents included in context above]`,
          );
        }

        const rot = await callOpenRouterWithRotation({
          client: context.supabase,
          agent: "copilot",
          pool,
          envelope: {
            ...envelope,
            tokenLedger: {
              ...envelope.tokenLedger,
              tokenBudget: aiSettings.tokenBudget || envelope.tokenLedger.tokenBudget,
            },
          },
          envFallbackKey: process.env["OPENROUTER_API_KEY"],
          model,
          temperature: temp,
          maxTokens: 2000,
          messages: [
            { role: "system", content: sysPrompt },
            ...prior,
            { role: "user", content: promptParts.join("\n\n") },
          ],
          referer: "https://therollingpin.rw/admin",
          title: "Winnie Super AI Copilot",
          userId: context.userId,
        });

        if (rot.ok) {
          usedModel = rot.usedModel;
          aiStatus = "live";
          tokenInfo = {
            promptTokens: rot.usage.promptTokens,
            completionTokens: rot.usage.completionTokens,
            totalTokens: rot.usage.totalTokens,
            usedSlot: rot.usedSlot,
            model: rot.usedModel,
          };

          const raw = rot.reply;
          const actionMatch = raw.match(/<ACTIONS>([\s\S]*?)<\/ACTIONS>/i);
          if (actionMatch?.[1]) {
            try {
              const parsed = JSON.parse(actionMatch[1].trim()) as ParsedCopilotAction[];
              if (Array.isArray(parsed) && parsed.length > 0) {
                stagedActions = parsed;
              }
            } catch {
              // Ignore malformed JSON gracefully
            }
          }

          const fileRegex = /<FILE\s+name="([^"]+)"(?:\s+mime="([^"]+)")?>([\s\S]*?)<\/FILE>/gi;
          let fm: RegExpExecArray | null;
          while ((fm = fileRegex.exec(raw)) !== null) {
            if (fm[1] && fm[3]) {
              generatedFiles.push({
                name: fm[1].trim(),
                mimeType: fm[2]?.trim() || "text/plain",
                content: fm[3].trim(),
              });
            }
          }

          replyText = stripMarkdownClutter(
            raw
              .replace(/<ACTIONS>[\s\S]*?<\/ACTIONS>/gi, "")
              .replace(/<FILE\s+name="[^"]+"(?:\s+mime="[^"]+")?>[\s\S]*?<\/FILE>/gi, ""),
          );
          if (!replyText && stagedActions.length > 0) {
            replyText = `Ready to run ${stagedActions.length} action(s): ${stagedActions.map(describeCopilotAction).join(" · ")}.`;
          }
        } else {
          aiError = rot.error || "OpenRouter failed across all active key slots.";
          aiStatus = "error";
        }
      } catch (err) {
        aiError = err instanceof Error ? err.message : "OpenRouter call threw an unexpected error.";
        aiStatus = "error";
      }
    }

    if (!replyText) {
      const lower = data.message.toLowerCase();
      const firstAttachedUrl = data.attachedImages[0]?.url;
      const inlineUrlMatch = data.message.match(/https?:\/\/[^\s"'<>]+/i)?.[0];
      const targetImageUrl = firstAttachedUrl || inlineUrlMatch;

      const priceMatch = data.message.match(/set\s+(?:the\s+)?price\s+(?:of|for)\s+(.+?)\s+to\s+(\d+)/i);
      const stockMatch = data.message.match(/set\s+(?:the\s+)?stock\s+(?:of|for)\s+(.+?)\s+to\s+(\d+)/i);
      const addProdMatch = data.message.match(/^(?:add|create)\s+product\s+(.+?)\s+(\d+)(?:\s+in\s+(.+))?$/i);
      const delProdMatch = data.message.match(/^(?:delete|remove)\s+product\s+(.+)$/i);
      const delMediaMatch = data.message.match(/(?:delete|remove)\s+(?:the\s+)?(?:image|photo|media|file)\s+["']?([^"']+?)["']?(?:\s+from\s+(?:media|library|storage|gallery))?$/i);
      const adminSecMatch = data.message.match(/(?:add|create)\s+(?:a\s+)?(?:admin\s+)?section\s+["']?([^"']+?)["']?(?:\s+(?:to|in)\s+(settings|dashboard|overview|all))?$/i);
      const pageVisMatch = data.message.match(/(hide|unpublish|publish|show)\s+(?:the\s+)?(\/?[a-z-]+)(?:\s+page)?/i);

      if (adminSecMatch || /admin\s+panel|suite\s+title|announcement/i.test(lower)) {
        const title = adminSecMatch?.[1]?.trim() || "Operations Checklist";
        const target = adminSecMatch?.[2]?.toLowerCase() === "overview" ? "dashboard" : (adminSecMatch?.[2]?.toLowerCase() || "settings");
        stagedActions = [
          {
            type: "update_admin_panel",
            addSectionTitle: title,
            addSectionDescription: `Created by Admin via Winnie Copilot inside ${target}`,
            addSectionTarget: target,
            addSectionBadge: "Admin Tool",
          },
        ];
        replyText = `Prepared Admin Panel section "${title}" inside ${target}.`;
      } else if (pageVisMatch && /(page|about|menu|shop|bespoke|atelier|blog|contact|recipes|creations|gallery|book)/.test(lower)) {
        const makeVisible = /publish|show/.test(pageVisMatch[1]!.toLowerCase());
        const targetPg = normalizeCopilotPageKey(pageVisMatch[2]!);
        stagedActions = [{ type: "set_page_visibility", page: targetPg, visible: makeVisible }];
        replyText = `Ready to ${makeVisible ? "publish live" : "unpublish & hide"} "${targetPg}".`;
      } else if (delMediaMatch && !/about|home|shop|menu|page/.test(lower)) {
        stagedActions = [{ type: "delete_media_asset", target: delMediaMatch[1]!.trim() }];
        replyText = `Prepared removal of "${delMediaMatch[1]!.trim()}" from Media Library & Storage.`;
      } else if (/(?:replace|change|update|set|add|remove|delete).*(?:image|photo|picture).*(?:about|home|shop|menu|contact|chef|creations|recipes|book|blog|collections)/i.test(lower) || (targetImageUrl && /about|home|shop|menu|contact|page/.test(lower))) {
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
          stagedActions = [{ type: "delete_site_section", page: pg, sectionLabel: sectionHint, imageOnly: true }];
          replyText = `Prepared image removal for ${pg} (${sectionHint}).`;
        } else if (targetImageUrl) {
          stagedActions = /\badd\b/.test(lower) && /section|new|gallery/.test(lower)
            ? [
                {
                  type: "add_site_section",
                  page: pg,
                  label: "Copilot Gallery Addition",
                  heading: `New Showcase on ${pg.toUpperCase()}`,
                  body: "Updated via Winnie AI Copilot.",
                  imageUrl: targetImageUrl,
                },
              ]
            : [{ type: "update_site_page", page: pg, sectionLabel: sectionHint, imageUrl: targetImageUrl }];
          replyText = `Prepared image update for ${pg} (${sectionHint}).`;
        } else {
          replyText = `Attach/upload an image below or provide a Media Library URL for the ${pg} page.`;
        }
      } else if (priceMatch) {
        stagedActions = [{ type: "update_product", target: priceMatch[1]!.trim(), price_rwf: Number(priceMatch[2]) }];
        replyText = `Prepared price update for "${priceMatch[1]!.trim()}" → ${priceMatch[2]} RWF.`;
      } else if (stockMatch) {
        stagedActions = [{ type: "update_product", target: stockMatch[1]!.trim(), stock_quantity: Number(stockMatch[2]) }];
        replyText = `Prepared stock update for "${stockMatch[1]!.trim()}" → ${stockMatch[2]}.`;
      } else if (addProdMatch) {
        stagedActions = [
          {
            type: "create_product",
            name: addProdMatch[1]!.trim(),
            price_rwf: Number(addProdMatch[2]),
            category: addProdMatch[3]?.trim() || "Pastries & Treats",
            ...(targetImageUrl ? { image_url: targetImageUrl } : {}),
          },
        ];
        replyText = `Prepared new product "${addProdMatch[1]!.trim()}" (${addProdMatch[2]} RWF).`;
      } else if (delProdMatch) {
        stagedActions = [{ type: "delete_product", target: delProdMatch[1]!.trim() }];
        replyText = `Prepared deletion of "${delProdMatch[1]!.trim()}".`;
      } else if (/csv|export|report|download/i.test(lower)) {
        const csvLines = [
          "Product,Category,Price_RWF,Stock",
          ...liveProds.map((p) => `"${p.name}","${p.category}",${p.price_rwf},${p.stock_quantity ?? 0}`),
        ].join("\n");
        generatedFiles.push({
          name: `rollingpin-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
          mimeType: "text/csv",
          content: csvLines,
        });
        replyText = `Generated live inventory CSV covering ${liveProds.length} products.`;
      } else if (/\b(summary|overview|orders|revenue|inventory|stock)\b/.test(lower)) {
        const rev = liveOrders.reduce((s, o) => s + (o.status !== "cancelled" ? o.total_rwf : 0), 0);
        const lowStock = liveProds.filter((p) => (p.stock_quantity ?? 0) <= 5).map((p) => p.name);
        replyText = `Live Summary: ${liveProds.length} products across ${liveCats.length} categories, ${liveOrders.length} orders totaling ${rev.toLocaleString()} RWF, ${liveMedia.length} media assets.${lowStock.length ? ` Low stock: ${lowStock.join(", ")}.` : " Inventory healthy."}`;
      } else {
        replyText = `Winnie Super AI Copilot active (${model}, ${liveProds.length} products, ${liveMedia.length} media assets, GitHub ${githubToken ? "connected" : "needs PAT"}). Mode: ${turboMode ? "TURBO" : autonomousMode ? "AUTONOMOUS" : "REVIEW"}.`;
      }
    }

    // Filter actions against configured capability permissions
    const perms = aiSettings.permissions;
    const filteredActions = stagedActions.filter((a) => {
      if (a.type === "github_commit_to_main") return perms.githubMainCommits;
      if (a.type === "update_admin_panel") return perms.adminPanelStructure;
      if (["update_site_page", "add_site_section", "delete_site_section", "set_page_visibility", "update_business_contact"].includes(a.type)) return perms.cmsPages;
      if (["add_media_asset", "delete_media_asset"].includes(a.type)) return perms.mediaStorage;
      return perms.databaseCrud;
    });

    // TURBO MODE: run every action immediately with zero confirmation gate.
    // AUTONOMOUS MODE: run non-git actions immediately; stage GitHub commits behind blue button.
    let autoExecuted = false;
    let executedOps: string[] = [];
    let updatedSiteDocument: SiteDocument | undefined = undefined;
    let remainingToConfirm: ParsedCopilotAction[] = filteredActions;

    if (filteredActions.length > 0 && (turboMode || autonomousMode)) {
      const immediate = turboMode
        ? filteredActions
        : filteredActions.filter((a) => a.type !== "github_commit_to_main");
      const deferred = turboMode
        ? []
        : filteredActions.filter((a) => a.type === "github_commit_to_main");

      if (immediate.length > 0) {
        const batchRes = await runCopilotActionBatch(context, actorEmail, immediate);
        executedOps = batchRes.executedOps;
        updatedSiteDocument = batchRes.updatedSiteDocument;
        autoExecuted = true;
      }
      remainingToConfirm = deferred;
    }

    const pendingPlan: CopilotPendingPlan | undefined =
      remainingToConfirm.length > 0
        ? {
            summary: remainingToConfirm.map(describeCopilotAction).join(" · "),
            hasGitCommit: remainingToConfirm.some((a) => a.type === "github_commit_to_main"),
            actionsJson: JSON.stringify(remainingToConfirm),
            items: remainingToConfirm.map(describeCopilotAction),
          }
        : undefined;

    return {
      reply: aiError && aiStatus === "error" && !stagedActions.length
        ? `${replyText}\n\n[Diagnostic] Live model (${model}) could not respond: ${aiError}`
        : replyText,
      pendingPlan,
      usedModel,
      aiError,
      aiStatus,
      generatedFiles,
      tokenInfo,
      autoExecuted,
      executedOps,
      updatedSiteDocument,
      mode: turboMode ? ("turbo" as const) : autonomousMode ? ("autonomous" as const) : ("review" as const),
    };
  });
