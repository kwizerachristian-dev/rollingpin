-- 0006_system_rollback_and_media_storage.sql
-- System-wide change history & one-click rollback checkpoints across ALL modules
-- Safe, idempotent migration.

CREATE TABLE IF NOT EXISTS public.system_change_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NULL,
  actor_email text NOT NULL DEFAULT 'administrator',
  actor_type text NOT NULL DEFAULT 'admin' CHECK (actor_type IN ('admin', 'ai_agent', 'system')),
  module text NOT NULL,
  action text NOT NULL,
  target_table text NOT NULL DEFAULT '',
  target_id text NULL,
  summary text NOT NULL,
  previous_data jsonb NULL,
  next_data jsonb NULL,
  rolled_back_at timestamptz NULL,
  rolled_back_by text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_system_change_history_created
  ON public.system_change_history (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_system_change_history_module
  ON public.system_change_history (module, created_at DESC);

ALTER TABLE public.system_change_history ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'system_change_history'
      AND policyname = 'Admins manage system_change_history'
  ) THEN
    CREATE POLICY "Admins manage system_change_history"
      ON public.system_change_history FOR ALL TO authenticated
      USING (public.has_role(auth.uid(), 'admin'))
      WITH CHECK (public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;

GRANT ALL ON public.system_change_history TO authenticated;
GRANT ALL ON public.system_change_history TO service_role;

-- Ensure storage delete policy exists on bakery-media for admins too
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'Admins delete bakery-media'
  ) THEN
    CREATE POLICY "Admins delete bakery-media"
      ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id = 'bakery-media' AND public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;

SELECT COUNT(*) AS system_history_rows FROM public.system_change_history;
