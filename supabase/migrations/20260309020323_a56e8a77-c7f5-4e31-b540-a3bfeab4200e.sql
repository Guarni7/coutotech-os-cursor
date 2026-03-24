
-- Helper: check if ordem belongs to user's empresa
CREATE OR REPLACE FUNCTION public.ordem_belongs_to_user_empresa(_ordem_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.ordens_servico
    WHERE id = _ordem_id
      AND (empresa_id = get_user_empresa_id(auth.uid()) OR has_role(auth.uid(), 'super_admin'::app_role))
  )
$$;

-- Helper: check if venda belongs to user's empresa
CREATE OR REPLACE FUNCTION public.venda_belongs_to_user_empresa(_venda_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.vendas
    WHERE id = _venda_id
      AND (empresa_id = get_user_empresa_id(auth.uid()) OR has_role(auth.uid(), 'super_admin'::app_role))
  )
$$;

-- Fix os_produtos RLS
DROP POLICY IF EXISTS "os_produtos_auth" ON public.os_produtos;
CREATE POLICY "os_produtos_tenant" ON public.os_produtos
  FOR ALL TO authenticated
  USING (ordem_belongs_to_user_empresa(ordem_id))
  WITH CHECK (ordem_belongs_to_user_empresa(ordem_id));

-- Fix os_servicos RLS
DROP POLICY IF EXISTS "os_servicos_auth" ON public.os_servicos;
CREATE POLICY "os_servicos_tenant" ON public.os_servicos
  FOR ALL TO authenticated
  USING (ordem_belongs_to_user_empresa(ordem_id))
  WITH CHECK (ordem_belongs_to_user_empresa(ordem_id));

-- Fix venda_itens RLS
DROP POLICY IF EXISTS "venda_itens_auth" ON public.venda_itens;
CREATE POLICY "venda_itens_tenant" ON public.venda_itens
  FOR ALL TO authenticated
  USING (venda_belongs_to_user_empresa(venda_id))
  WITH CHECK (venda_belongs_to_user_empresa(venda_id));

-- Fix profiles SELECT: allow same-company users to see each other
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR empresa_id = get_user_empresa_id(auth.uid())
    OR has_role(auth.uid(), 'super_admin'::app_role)
  );
