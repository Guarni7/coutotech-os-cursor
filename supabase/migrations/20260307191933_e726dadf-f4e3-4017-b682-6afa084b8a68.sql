
-- Planos table
CREATE TABLE public.planos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  slug text NOT NULL UNIQUE,
  preco numeric NOT NULL DEFAULT 0,
  max_usuarios integer DEFAULT 2,
  max_clientes integer DEFAULT 200,
  max_ordens_mes integer DEFAULT 50,
  recursos jsonb DEFAULT '[]'::jsonb,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.planos (nome, slug, preco, max_usuarios, max_clientes, max_ordens_mes, recursos) VALUES
('Básico', 'basico', 39, 2, 200, 50, '["dashboard","clientes","servicos","produtos","ordens","pdf"]'::jsonb),
('Profissional', 'profissional', 69, 5, 1000, -1, '["dashboard","clientes","servicos","produtos","ordens","pdf","estoque","relatorios","graficos","historico"]'::jsonb),
('Premium', 'premium', 129, -1, -1, -1, '["dashboard","clientes","servicos","produtos","ordens","pdf","estoque","relatorios","graficos","historico","personalizacao","api","suporte_prioritario"]'::jsonb);

-- Add multi-tenant fields to empresa
ALTER TABLE public.empresa ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ativo';
ALTER TABLE public.empresa ADD COLUMN IF NOT EXISTS plano_id uuid REFERENCES public.planos(id);

-- Profiles table
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  empresa_id uuid REFERENCES public.empresa(id) ON DELETE SET NULL,
  nome text NOT NULL DEFAULT '',
  email text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- User roles
CREATE TYPE public.app_role AS ENUM ('super_admin', 'admin', 'tecnico', 'atendente');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE(user_id, role)
);

-- Add empresa_id to all data tables
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresa(id);
ALTER TABLE public.fornecedores ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresa(id);
ALTER TABLE public.produtos ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresa(id);
ALTER TABLE public.servicos ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresa(id);
ALTER TABLE public.ordens_servico ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresa(id);
ALTER TABLE public.vendas ADD COLUMN IF NOT EXISTS empresa_id uuid REFERENCES public.empresa(id);

-- Security definer functions
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.get_user_empresa_id(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT empresa_id FROM public.profiles WHERE id = _user_id LIMIT 1
$$;

-- Registration function (SECURITY DEFINER bypasses RLS)
CREATE OR REPLACE FUNCTION public.register_empresa(
  _nome_empresa text,
  _user_id uuid,
  _user_email text,
  _user_nome text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _empresa_id uuid;
  _is_first boolean;
  _basico_id uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id) THEN
    SELECT empresa_id INTO _empresa_id FROM public.profiles WHERE id = _user_id;
    RETURN _empresa_id;
  END IF;

  SELECT NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) INTO _is_first;
  SELECT id INTO _basico_id FROM public.planos WHERE slug = 'basico' LIMIT 1;

  INSERT INTO public.empresa (nome, nome_fantasia, plano_id)
  VALUES (_nome_empresa, _nome_empresa, _basico_id)
  RETURNING id INTO _empresa_id;

  INSERT INTO public.profiles (id, empresa_id, nome, email)
  VALUES (_user_id, _empresa_id, _user_nome, _user_email);

  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'admin');

  IF _is_first THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'super_admin');
  END IF;

  RETURN _empresa_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_empresa TO anon, authenticated;

-- RLS on new tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.planos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select" ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "profiles_insert" ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_update" ON public.profiles FOR UPDATE
  USING (id = auth.uid());

CREATE POLICY "roles_select" ON public.user_roles FOR SELECT
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "roles_manage" ON public.user_roles FOR ALL
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "planos_select" ON public.planos FOR SELECT USING (true);
CREATE POLICY "planos_manage" ON public.planos FOR ALL
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- Update empresa RLS for multi-tenant
DROP POLICY IF EXISTS "Allow all access to empresa" ON public.empresa;
CREATE POLICY "empresa_select" ON public.empresa FOR SELECT
  USING (id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "empresa_update" ON public.empresa FOR UPDATE
  USING (id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "empresa_insert" ON public.empresa FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "empresa_delete" ON public.empresa FOR DELETE
  USING (public.has_role(auth.uid(), 'super_admin'));

-- Tenant isolation for data tables
DROP POLICY IF EXISTS "Allow all access to clientes" ON public.clientes;
CREATE POLICY "clientes_tenant" ON public.clientes FOR ALL
  USING (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Allow all access to fornecedores" ON public.fornecedores;
CREATE POLICY "fornecedores_tenant" ON public.fornecedores FOR ALL
  USING (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Allow all access to produtos" ON public.produtos;
CREATE POLICY "produtos_tenant" ON public.produtos FOR ALL
  USING (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Allow all access to servicos" ON public.servicos;
CREATE POLICY "servicos_tenant" ON public.servicos FOR ALL
  USING (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Allow all access to ordens_servico" ON public.ordens_servico;
CREATE POLICY "ordens_servico_tenant" ON public.ordens_servico FOR ALL
  USING (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Allow all access to vendas" ON public.vendas;
CREATE POLICY "vendas_tenant" ON public.vendas FOR ALL
  USING (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (empresa_id = public.get_user_empresa_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));

-- Child tables - require auth only (accessed via parent)
DROP POLICY IF EXISTS "Allow all access to os_servicos" ON public.os_servicos;
CREATE POLICY "os_servicos_auth" ON public.os_servicos FOR ALL
  USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Allow all access to os_produtos" ON public.os_produtos;
CREATE POLICY "os_produtos_auth" ON public.os_produtos FOR ALL
  USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Allow all access to venda_itens" ON public.venda_itens;
CREATE POLICY "venda_itens_auth" ON public.venda_itens FOR ALL
  USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- Storage policies - require auth for uploads
DROP POLICY IF EXISTS "Allow upload empresa-logo" ON storage.objects;
CREATE POLICY "Allow upload empresa-logo auth" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'empresa-logo' AND auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Allow update empresa-logo" ON storage.objects;
CREATE POLICY "Allow update empresa-logo auth" ON storage.objects FOR UPDATE
  USING (bucket_id = 'empresa-logo' AND auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Allow delete empresa-logo" ON storage.objects;
CREATE POLICY "Allow delete empresa-logo auth" ON storage.objects FOR DELETE
  USING (bucket_id = 'empresa-logo' AND auth.uid() IS NOT NULL);
