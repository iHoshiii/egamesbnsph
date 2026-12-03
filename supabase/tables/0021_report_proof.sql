-- Store private storage proof path for reports (required when reporting a midman)
ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS proof_storage_path text;
