export interface OpenRouterModelOption {
  id: string;
  label: string;
  badge: string;
  contextWindow: string;
  recommendedFor: "copilot" | "sales" | "both";
}

/**
 * Verified live OpenRouter model IDs (checked against https://openrouter.ai/api/v1/models).
 */
export const OPENROUTER_MODEL_OPTIONS: OpenRouterModelOption[] = [
  {
    id: "z-ai/glm-5.3",
    label: "GLM-5.3 (Z.ai Reasoning)",
    badge: "Flagship",
    contextWindow: "1M tokens",
    recommendedFor: "copilot",
  },
  {
    id: "z-ai/glm-5.3-flash",
    label: "GLM-5.3 Flash (Fast Reasoning)",
    badge: "Fast",
    contextWindow: "1M tokens",
    recommendedFor: "both",
  },
  {
    id: "z-ai/glm-5.3:free",
    label: "GLM-5.3 (Free Tier)",
    badge: "Free",
    contextWindow: "1M tokens",
    recommendedFor: "both",
  },
  {
    id: "openai/gpt-4o-mini",
    label: "GPT-4o Mini (OpenAI)",
    badge: "Default Sales",
    contextWindow: "128K tokens",
    recommendedFor: "sales",
  },
  {
    id: "anthropic/claude-sonnet-4.6",
    label: "Claude Sonnet 4.6 (Anthropic)",
    badge: "Editorial",
    contextWindow: "200K tokens",
    recommendedFor: "copilot",
  },
  {
    id: "google/gemini-3.5-flash",
    label: "Gemini 3.5 Flash (Google)",
    badge: "Fast",
    contextWindow: "1M tokens",
    recommendedFor: "both",
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct",
    label: "Llama 3.3 70B Instruct",
    badge: "Open",
    contextWindow: "131K tokens",
    recommendedFor: "both",
  },
];

const DEPRECATED_MODEL_MAP: Record<string, string> = {
  "anthropic/claude-3.5-sonnet": "anthropic/claude-sonnet-4.6",
  "anthropic/claude-3-5-sonnet": "anthropic/claude-sonnet-4.6",
  "google/gemini-2.5-flash": "google/gemini-3.5-flash",
  "google/gemini-2.0-flash": "google/gemini-3.5-flash",
};

/**
 * Automatically maps retired OpenRouter model IDs saved in older DB rows to live verified IDs.
 */
export function normalizeOpenRouterModelId(rawModel: string | null | undefined, fallback: string): string {
  const clean = (rawModel ?? "").trim();
  if (!clean) return fallback;
  return DEPRECATED_MODEL_MAP[clean] ?? clean;
}

export function isReasoningModelId(modelId: string): boolean {
  return /glm-5|deepseek-r1|\bo1\b|\bo3\b|reasoning/i.test(modelId);
}

export const OPENROUTER_MODELS = OPENROUTER_MODEL_OPTIONS.map((m) => m.id);
export const DEFAULT_SALES_MODEL = "openai/gpt-4o-mini";
export const DEFAULT_COPILOT_MODEL = "z-ai/glm-5.3";
export const MAX_ROTATED_API_KEYS = 6;

export const DEFAULT_SALES_PERSONA =
  "You are Winnie – Your Sales Assistant for The Rolling Pin Bakery & Atelier in Kigali, Rwanda (785 KK 785 St, At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic; WhatsApp +250783354419). Help customers explore freshly baked breads, pastries, cakes, and delivery zones warmly, accurately, and concisely in EN, RW, or FR.";

export const DEFAULT_COPILOT_PERSONA =
  "You are Winnie Super AI Copilot — the elite, full-access executive architect and operations engineer for The Rolling Pin Bakery & Atelier. Understand the administrator's true intent immediately from concise instructions, infer sensible defaults, execute cleanly across Frontend CMS, Database, Products, Orders, Media/Storage, Admin Panel Structure, Documents, and GitHub main without asking unnecessary follow-up questions. Be crisp, decisive, and thorough.";

export function estimateTokensFromText(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return Math.max(1, Math.ceil(clean.length / 4));
}

export function formatTokenCount(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(2)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(Math.round(count));
}
