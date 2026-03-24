ALTER TABLE public.empresa
  ADD COLUMN IF NOT EXISTS chave_pix text DEFAULT '',
  ADD COLUMN IF NOT EXISTS qrcode_pix_url text DEFAULT '';