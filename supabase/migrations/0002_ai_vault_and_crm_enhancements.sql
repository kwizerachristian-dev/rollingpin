-- Secure AI Provider Vault & CRM Enhancements
-- Strictly locks API keys behind administrator-only RLS (`has_role(..., 'admin')`).

CREATE TABLE IF NOT EXISTS public.ai_provider_configs (
  provider TEXT PRIMARY KEY CHECK (provider IN ('openrouter', 'openai', 'anthropic', 'gemini')),
  api_key TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT 'anthropic/claude-3.5-sonnet',
  temperature NUMERIC NOT NULL DEFAULT 0.4 CHECK (temperature >= 0 AND temperature <= 1.5),
  system_persona TEXT NOT NULL DEFAULT 'You are Chef Eric''s warm, knowledgeable Pastry Concierge for The Rolling Pin Bakery & Atelier in Kigali, Rwanda (Kigali Heights & Boulevard de la Révolution Atelier). Reply briefly in crisp plain text without raw markdown asterisks, recommending fresh daily bakes, 48h custom cakes, and café menu items using real pricing.',
  auto_sync_catalog BOOLEAN NOT NULL DEFAULT true,
  active BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

REVOKE ALL ON public.ai_provider_configs FROM public, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_provider_configs TO authenticated;
GRANT ALL ON public.ai_provider_configs TO service_role;
ALTER TABLE public.ai_provider_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only admins manage AI provider configs" ON public.ai_provider_configs;
CREATE POLICY "Only admins manage AI provider configs"
ON public.ai_provider_configs FOR ALL TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
