
-- Add missing subscription columns to empresa table
ALTER TABLE public.empresa 
  ADD COLUMN IF NOT EXISTS assinatura_status text NOT NULL DEFAULT 'teste_gratis',
  ADD COLUMN IF NOT EXISTS assinatura_inicio timestamptz DEFAULT now(),
  ADD COLUMN IF NOT EXISTS assinatura_vencimento timestamptz DEFAULT (now() + interval '14 days'),
  ADD COLUMN IF NOT EXISTS trial_dias integer DEFAULT 14;

-- Create empresa for abdulai test user
DO $$
DECLARE
  _user_id uuid := '55bd2532-59d8-44a8-9b4b-12d5e180df79';
  _empresa_id uuid;
  _plano_id uuid;
BEGIN
  SELECT id INTO _plano_id FROM public.planos WHERE slug = 'basico' LIMIT 1;
  
  INSERT INTO public.empresa (nome, nome_fantasia, plano_id, assinatura_status, assinatura_inicio, assinatura_vencimento, trial_dias)
  VALUES ('Empresa Teste', 'Empresa Teste', _plano_id, 'teste_gratis', now(), now() + interval '14 days', 14)
  RETURNING id INTO _empresa_id;
  
  INSERT INTO public.profiles (id, empresa_id, nome, email)
  VALUES (_user_id, _empresa_id, 'Abdulai Teste', 'abdulai1360@uorak.com')
  ON CONFLICT (id) DO NOTHING;
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
END $$;
