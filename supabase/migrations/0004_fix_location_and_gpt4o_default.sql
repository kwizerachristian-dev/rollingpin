-- Set default OpenRouter model to openai/gpt-4o-mini and clean legacy stored business location in site_documents
ALTER TABLE IF EXISTS public.ai_provider_configs
  ALTER COLUMN model SET DEFAULT 'openai/gpt-4o-mini';

UPDATE public.ai_provider_configs
SET model = 'openai/gpt-4o-mini'
WHERE provider = 'openrouter' AND (model = 'anthropic/claude-3.5-sonnet' OR model IS NULL OR model = '');

UPDATE public.site_documents
SET
  published_json = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            published_json,
            '{business,address}',
            '"785 KK 785 St"'::jsonb,
            true
          ),
          '{business,pickupLandmark}',
          '"At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic"'::jsonb,
          true
        ),
        '{business,googleMapsUrl}',
        '"https://www.google.com/maps/search/?api=1&query=785+KK+785+St+Gikondo+Kigali+Rwanda"'::jsonb,
        true
      ),
      '{business,whatsappPhone}',
      '"+250783354419"'::jsonb,
      true
    ),
    '{business,whatsappUrl}',
    '"https://wa.me/250783354419"'::jsonb,
    true
  ),
  draft_json = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            draft_json,
            '{business,address}',
            '"785 KK 785 St"'::jsonb,
            true
          ),
          '{business,pickupLandmark}',
          '"At École Les Poussins, Gikondo, opposite Imvugo Niyo Ngiro Clinic"'::jsonb,
          true
        ),
        '{business,googleMapsUrl}',
        '"https://www.google.com/maps/search/?api=1&query=785+KK+785+St+Gikondo+Kigali+Rwanda"'::jsonb,
        true
      ),
      '{business,whatsappPhone}',
      '"+250783354419"'::jsonb,
      true
    ),
    '{business,whatsappUrl}',
    '"https://wa.me/250783354419"'::jsonb,
    true
  )
WHERE key = 'main';
