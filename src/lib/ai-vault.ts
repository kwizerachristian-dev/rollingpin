import {
  DEFAULT_COPILOT_MODEL,
  DEFAULT_COPILOT_PERSONA,
  DEFAULT_SALES_MODEL,
  DEFAULT_SALES_PERSONA,
  MAX_ROTATED_API_KEYS,
  normalizeOpenRouterModelId,
} from "@/lib/ai-models";

export type ApiKeySlotStatus = "ready" | "empty" | "exhausted" | "rate_limited" | "invalid";

export interface StoredApiKeySlot {
  slot: number; // 1..6
  label: string;
  key: string;
  active: boolean;
  status: ApiKeySlotStatus;
  requests: number;
  tokensUsed: number;
  lastError?: string | undefined;
  lastUsedAt?: string | undefined;
}

export interface MaskedApiKeySlot {
  slot: number;
  label: string;
  hasKey: boolean;
  maskedKey: string;
  active: boolean;
  status: ApiKeySlotStatus;
  requests: number;
  tokensUsed: number;
  lastError?: string | undefined;
  lastUsedAt?: string | undefined;
}

export interface TokenUsageLedger {
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  copilotTokens: number;
  salesTokens: number;
  copilotRequests: number;
  salesRequests: number;
  tokenBudget: number;
  lastUpdatedAt: string | null;
}

export interface StoredPersonaEnvelope {
  v: 2;
  salesPersona: string;
  copilotPersona: string;
  salesModel: string;
  copilotModel: string;
  tokenLedger: TokenUsageLedger;
}

export function maskApiKey(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 10) return "••••••••";
  return `${trimmed.slice(0, 8)}••••••${trimmed.slice(-4)}`;
}

export function createEmptyKeyPool(): StoredApiKeySlot[] {
  return Array.from({ length: MAX_ROTATED_API_KEYS }, (_, idx) => ({
    slot: idx + 1,
    label: idx === 0 ? "Primary Key" : `Backup Key ${idx}`,
    key: "",
    active: true,
    status: "empty",
    requests: 0,
    tokensUsed: 0,
  }));
}

export function createEmptyTokenLedger(budget = 1_000_000): TokenUsageLedger {
  return {
    totalTokens: 0,
    promptTokens: 0,
    completionTokens: 0,
    copilotTokens: 0,
    salesTokens: 0,
    copilotRequests: 0,
    salesRequests: 0,
    tokenBudget: Math.max(10_000, budget),
    lastUpdatedAt: null,
  };
}

/**
 * Parses either a legacy plain single API key string OR a v2 JSON key-rotation pool envelope.
 */
export function parseStoredKeyPool(rawApiKey: string | null | undefined): StoredApiKeySlot[] {
  const pool = createEmptyKeyPool();
  const raw = (rawApiKey ?? "").trim();
  if (!raw) return pool;

  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as { v?: number; keys?: Partial<StoredApiKeySlot>[] };
      if (Array.isArray(parsed.keys)) {
        for (const item of parsed.keys) {
          const slotIdx = Number(item.slot) - 1;
          if (slotIdx < 0 || slotIdx >= MAX_ROTATED_API_KEYS) continue;
          const key = typeof item.key === "string" ? item.key.trim() : "";
          pool[slotIdx] = {
            slot: slotIdx + 1,
            label: typeof item.label === "string" && item.label.trim() ? item.label.trim() : pool[slotIdx]!.label,
            key,
            active: item.active !== false,
            status: !key ? "empty" : (item.status && item.status !== "empty" ? item.status : "ready"),
            requests: Number(item.requests ?? 0) || 0,
            tokensUsed: Number(item.tokensUsed ?? 0) || 0,
            lastError: item.lastError,
            lastUsedAt: item.lastUsedAt,
          };
        }
        return pool;
      }
    } catch {
      // Fall through to legacy plain key handling
    }
  }

  // Legacy single plain key placed cleanly in slot 1
  pool[0] = {
    ...pool[0]!,
    key: raw,
    active: true,
    status: "ready",
  };
  return pool;
}

export function serializeKeyPool(pool: StoredApiKeySlot[]): string {
  return JSON.stringify({
    v: 2,
    keys: pool.slice(0, MAX_ROTATED_API_KEYS),
  });
}

export function toMaskedKeyPool(pool: StoredApiKeySlot[]): MaskedApiKeySlot[] {
  return pool.map((s) => ({
    slot: s.slot,
    label: s.label,
    hasKey: Boolean(s.key.trim()),
    maskedKey: maskApiKey(s.key),
    active: s.active,
    status: !s.key.trim() ? "empty" : s.status === "empty" ? "ready" : s.status,
    requests: s.requests,
    tokensUsed: s.tokensUsed,
    lastError: s.lastError,
    lastUsedAt: s.lastUsedAt,
  }));
}

/**
 * Parses either a legacy plain persona string OR the v2 JSON envelope holding dual personas,
 * dual models, and the persistent token usage ledger.
 */
export function parsePersonaEnvelope(
  rawPersona: string | null | undefined,
  fallbackModel?: string | null,
): StoredPersonaEnvelope {
  const raw = (rawPersona ?? "").trim();
  const safeSalesModel = (fallbackModel ?? "").trim() || DEFAULT_SALES_MODEL;

  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as Partial<StoredPersonaEnvelope>;
      if (parsed.v === 2) {
        const ledger = parsed.tokenLedger ?? createEmptyTokenLedger();
        return {
          v: 2,
          salesPersona: parsed.salesPersona?.trim() || DEFAULT_SALES_PERSONA,
          copilotPersona: parsed.copilotPersona?.trim() || DEFAULT_COPILOT_PERSONA,
          salesModel: normalizeOpenRouterModelId(parsed.salesModel, safeSalesModel),
          copilotModel: normalizeOpenRouterModelId(parsed.copilotModel, DEFAULT_COPILOT_MODEL),
          tokenLedger: {
            totalTokens: Number(ledger.totalTokens ?? 0) || 0,
            promptTokens: Number(ledger.promptTokens ?? 0) || 0,
            completionTokens: Number(ledger.completionTokens ?? 0) || 0,
            copilotTokens: Number(ledger.copilotTokens ?? 0) || 0,
            salesTokens: Number(ledger.salesTokens ?? 0) || 0,
            copilotRequests: Number(ledger.copilotRequests ?? 0) || 0,
            salesRequests: Number(ledger.salesRequests ?? 0) || 0,
            tokenBudget: Math.max(10_000, Number(ledger.tokenBudget ?? 1_000_000) || 1_000_000),
            lastUpdatedAt: ledger.lastUpdatedAt ?? null,
          },
        };
      }
    } catch {
      // Treat as legacy plain persona text
    }
  }

  return {
    v: 2,
    salesPersona: raw || DEFAULT_SALES_PERSONA,
    copilotPersona: DEFAULT_COPILOT_PERSONA,
    salesModel: safeSalesModel,
    copilotModel: DEFAULT_COPILOT_MODEL,
    tokenLedger: createEmptyTokenLedger(),
  };
}

export function serializePersonaEnvelope(env: StoredPersonaEnvelope): string {
  return JSON.stringify({ ...env, v: 2 });
}

export function selectRotationCandidates(
  pool: StoredApiKeySlot[],
  envFallbackKey?: string,
): Array<{ slot: number; key: string; isEnvFallback: boolean }> {
  const ready = pool.filter((s) => s.active && s.key.trim() && s.status === "ready");
  const rateLimited = pool.filter((s) => s.active && s.key.trim() && s.status === "rate_limited");
  const ordered = [...ready, ...rateLimited].map((s) => ({
    slot: s.slot,
    key: s.key.trim(),
    isEnvFallback: false,
  }));

  if (envFallbackKey?.trim() && !ordered.some((c) => c.key === envFallbackKey.trim())) {
    ordered.push({ slot: 0, key: envFallbackKey.trim(), isEnvFallback: true });
  }
  return ordered;
}

export function classifyOpenRouterFailure(status: number, bodyText = ""): ApiKeySlotStatus | null {
  const lower = bodyText.toLowerCase();
  if (status === 402 || lower.includes("insufficient credits") || lower.includes("quota") || lower.includes("balance")) {
    return "exhausted";
  }
  if (status === 429 || lower.includes("rate limit")) {
    return "rate_limited";
  }
  if (status === 401 || status === 403 || lower.includes("invalid api key")) {
    return "invalid";
  }
  return null;
}

export function applyTokenUsageToLedger(
  ledger: TokenUsageLedger,
  agent: "copilot" | "sales",
  usage: { promptTokens: number; completionTokens: number; totalTokens: number },
): TokenUsageLedger {
  const total = Math.max(0, Math.round(usage.totalTokens));
  return {
    ...ledger,
    totalTokens: ledger.totalTokens + total,
    promptTokens: ledger.promptTokens + Math.max(0, Math.round(usage.promptTokens)),
    completionTokens: ledger.completionTokens + Math.max(0, Math.round(usage.completionTokens)),
    copilotTokens: ledger.copilotTokens + (agent === "copilot" ? total : 0),
    salesTokens: ledger.salesTokens + (agent === "sales" ? total : 0),
    copilotRequests: ledger.copilotRequests + (agent === "copilot" ? 1 : 0),
    salesRequests: ledger.salesRequests + (agent === "sales" ? 1 : 0),
    lastUpdatedAt: new Date().toISOString(),
  };
}
