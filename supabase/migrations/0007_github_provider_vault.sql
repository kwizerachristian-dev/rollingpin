-- 0007_github_provider_vault.sql
-- Allow storing an Admin-only GitHub PAT alongside AI providers in public.ai_provider_configs
-- so Winnie AI Copilot can inspect and commit confirmed tasks to main.

ALTER TABLE public.ai_provider_configs
  DROP CONSTRAINT IF EXISTS ai_provider_configs_provider_check;

ALTER TABLE public.ai_provider_configs
  ADD CONSTRAINT ai_provider_configs_provider_check
  CHECK (provider IN ('openrouter', 'openai', 'anthropic', 'gemini', 'github'));

SELECT conname FROM pg_constraint WHERE conname = 'ai_provider_configs_provider_check';
