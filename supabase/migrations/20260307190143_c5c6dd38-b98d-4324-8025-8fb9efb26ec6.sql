
CREATE TABLE public.empresa (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL DEFAULT '',
  nome_fantasia text DEFAULT '',
  cnpj text DEFAULT '',
  inscricao_estadual text DEFAULT '',
  telefone text DEFAULT '',
  celular text DEFAULT '',
  email text DEFAULT '',
  endereco text DEFAULT '',
  bairro text DEFAULT '',
  cidade text DEFAULT '',
  estado text DEFAULT '',
  cep text DEFAULT '',
  logo_url text DEFAULT '',
  site text DEFAULT '',
  redes_sociais text DEFAULT '',
  observacoes text DEFAULT '',
  rodape_documento text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.empresa ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to empresa" ON public.empresa FOR ALL USING (true) WITH CHECK (true);

-- Insert default row
INSERT INTO public.empresa (nome, nome_fantasia) VALUES ('', '');

-- Storage bucket for logo
INSERT INTO storage.buckets (id, name, public) VALUES ('empresa-logo', 'empresa-logo', true);

CREATE POLICY "Allow public read empresa-logo" ON storage.objects FOR SELECT USING (bucket_id = 'empresa-logo');
CREATE POLICY "Allow upload empresa-logo" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'empresa-logo');
CREATE POLICY "Allow update empresa-logo" ON storage.objects FOR UPDATE USING (bucket_id = 'empresa-logo');
CREATE POLICY "Allow delete empresa-logo" ON storage.objects FOR DELETE USING (bucket_id = 'empresa-logo');
