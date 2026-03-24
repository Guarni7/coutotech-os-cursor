
-- Fix: All RLS policies are RESTRICTIVE which means nothing passes.
-- Solution: Drop restrictive policies and recreate as PERMISSIVE.

-- ========== EMPRESA ==========
DROP POLICY IF EXISTS "empresa_select" ON public.empresa;
DROP POLICY IF EXISTS "empresa_insert" ON public.empresa;
DROP POLICY IF EXISTS "empresa_update" ON public.empresa;
DROP POLICY IF EXISTS "empresa_delete" ON public.empresa;

CREATE POLICY "empresa_select" ON public.empresa FOR SELECT TO authenticated
USING ((id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "empresa_insert" ON public.empresa FOR INSERT TO authenticated
WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "empresa_update" ON public.empresa FOR UPDATE TO authenticated
USING ((id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "empresa_delete" ON public.empresa FOR DELETE TO authenticated
USING (has_role(auth.uid(), 'super_admin'::app_role));

-- ========== CLIENTES ==========
DROP POLICY IF EXISTS "clientes_tenant" ON public.clientes;

CREATE POLICY "clientes_tenant" ON public.clientes FOR ALL TO authenticated
USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- ========== FORNECEDORES ==========
DROP POLICY IF EXISTS "fornecedores_tenant" ON public.fornecedores;

CREATE POLICY "fornecedores_tenant" ON public.fornecedores FOR ALL TO authenticated
USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- ========== PRODUTOS ==========
DROP POLICY IF EXISTS "produtos_tenant" ON public.produtos;

CREATE POLICY "produtos_tenant" ON public.produtos FOR ALL TO authenticated
USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- ========== SERVICOS ==========
DROP POLICY IF EXISTS "servicos_tenant" ON public.servicos;

CREATE POLICY "servicos_tenant" ON public.servicos FOR ALL TO authenticated
USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- ========== ORDENS_SERVICO ==========
DROP POLICY IF EXISTS "ordens_servico_tenant" ON public.ordens_servico;

CREATE POLICY "ordens_servico_tenant" ON public.ordens_servico FOR ALL TO authenticated
USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- ========== VENDAS ==========
DROP POLICY IF EXISTS "vendas_tenant" ON public.vendas;

CREATE POLICY "vendas_tenant" ON public.vendas FOR ALL TO authenticated
USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- ========== OS_PRODUTOS ==========
DROP POLICY IF EXISTS "os_produtos_auth" ON public.os_produtos;

CREATE POLICY "os_produtos_auth" ON public.os_produtos FOR ALL TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- ========== OS_SERVICOS ==========
DROP POLICY IF EXISTS "os_servicos_auth" ON public.os_servicos;

CREATE POLICY "os_servicos_auth" ON public.os_servicos FOR ALL TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- ========== VENDA_ITENS ==========
DROP POLICY IF EXISTS "venda_itens_auth" ON public.venda_itens;

CREATE POLICY "venda_itens_auth" ON public.venda_itens FOR ALL TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- ========== PROFILES ==========
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update" ON public.profiles;

CREATE POLICY "profiles_select" ON public.profiles FOR SELECT TO authenticated
USING ((id = auth.uid()) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "profiles_insert" ON public.profiles FOR INSERT TO authenticated
WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update" ON public.profiles FOR UPDATE TO authenticated
USING (id = auth.uid());

-- ========== USER_ROLES ==========
DROP POLICY IF EXISTS "roles_select" ON public.user_roles;
DROP POLICY IF EXISTS "roles_manage" ON public.user_roles;

CREATE POLICY "roles_select" ON public.user_roles FOR SELECT TO authenticated
USING ((user_id = auth.uid()) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "roles_manage" ON public.user_roles FOR ALL TO authenticated
USING (has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

-- ========== PLANOS ==========
DROP POLICY IF EXISTS "planos_select" ON public.planos;
DROP POLICY IF EXISTS "planos_manage" ON public.planos;

CREATE POLICY "planos_select" ON public.planos FOR SELECT
USING (true);

CREATE POLICY "planos_manage" ON public.planos FOR ALL TO authenticated
USING (has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));
