
-- Drop restrictive policy and recreate as permissive for ordens_servico
DROP POLICY IF EXISTS "ordens_servico_tenant" ON public.ordens_servico;
CREATE POLICY "ordens_servico_tenant" ON public.ordens_servico
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- Fix all other restrictive policies too
DROP POLICY IF EXISTS "clientes_tenant" ON public.clientes;
CREATE POLICY "clientes_tenant" ON public.clientes
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "produtos_tenant" ON public.produtos;
CREATE POLICY "produtos_tenant" ON public.produtos
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "vendas_tenant" ON public.vendas;
CREATE POLICY "vendas_tenant" ON public.vendas
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "servicos_tenant" ON public.servicos;
CREATE POLICY "servicos_tenant" ON public.servicos
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "fornecedores_tenant" ON public.fornecedores;
CREATE POLICY "fornecedores_tenant" ON public.fornecedores
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "agendamentos_tenant" ON public.agendamentos;
CREATE POLICY "agendamentos_tenant" ON public.agendamentos
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "entradas_estoque_tenant" ON public.entradas_estoque;
CREATE POLICY "entradas_estoque_tenant" ON public.entradas_estoque
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "movimentacoes_tenant" ON public.movimentacoes_financeiras;
CREATE POLICY "movimentacoes_tenant" ON public.movimentacoes_financeiras
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "empresa_modulos_tenant" ON public.empresa_modulos;
CREATE POLICY "empresa_modulos_tenant" ON public.empresa_modulos
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "empresa_nomenclaturas_tenant" ON public.empresa_nomenclaturas;
CREATE POLICY "empresa_nomenclaturas_tenant" ON public.empresa_nomenclaturas
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- Fix os_produtos and os_servicos
DROP POLICY IF EXISTS "os_produtos_tenant" ON public.os_produtos;
CREATE POLICY "os_produtos_tenant" ON public.os_produtos
  FOR ALL TO authenticated
  USING (ordem_belongs_to_user_empresa(ordem_id))
  WITH CHECK (ordem_belongs_to_user_empresa(ordem_id));

DROP POLICY IF EXISTS "os_servicos_tenant" ON public.os_servicos;
CREATE POLICY "os_servicos_tenant" ON public.os_servicos
  FOR ALL TO authenticated
  USING (ordem_belongs_to_user_empresa(ordem_id))
  WITH CHECK (ordem_belongs_to_user_empresa(ordem_id));

-- Fix venda_itens
DROP POLICY IF EXISTS "venda_itens_tenant" ON public.venda_itens;
CREATE POLICY "venda_itens_tenant" ON public.venda_itens
  FOR ALL TO authenticated
  USING (venda_belongs_to_user_empresa(venda_id))
  WITH CHECK (venda_belongs_to_user_empresa(venda_id));

-- Fix empresa policies
DROP POLICY IF EXISTS "empresa_select" ON public.empresa;
CREATE POLICY "empresa_select" ON public.empresa
  FOR SELECT TO authenticated
  USING ((id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "empresa_update" ON public.empresa;
CREATE POLICY "empresa_update" ON public.empresa
  FOR UPDATE TO authenticated
  USING ((id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "empresa_insert" ON public.empresa;
CREATE POLICY "empresa_insert" ON public.empresa
  FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "empresa_delete" ON public.empresa;
CREATE POLICY "empresa_delete" ON public.empresa
  FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'super_admin'::app_role));

-- Fix profiles
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING ((id = auth.uid()) OR (empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "profiles_insert" ON public.profiles;
CREATE POLICY "profiles_insert" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "profiles_update" ON public.profiles;
CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid());

-- Fix user_roles
DROP POLICY IF EXISTS "roles_select" ON public.user_roles;
CREATE POLICY "roles_select" ON public.user_roles
  FOR SELECT TO authenticated
  USING ((user_id = auth.uid()) OR has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "roles_manage" ON public.user_roles;
CREATE POLICY "roles_manage" ON public.user_roles
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

-- Fix licencas
DROP POLICY IF EXISTS "licencas_select" ON public.licencas;
CREATE POLICY "licencas_select" ON public.licencas
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'super_admin'::app_role));

DROP POLICY IF EXISTS "licencas_manage" ON public.licencas;
CREATE POLICY "licencas_manage" ON public.licencas
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

-- Fix os_notificacoes
DROP POLICY IF EXISTS "os_notificacoes_tenant" ON public.os_notificacoes;
CREATE POLICY "os_notificacoes_tenant" ON public.os_notificacoes
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- Fix planos
DROP POLICY IF EXISTS "planos_select" ON public.planos;
CREATE POLICY "planos_select" ON public.planos
  FOR SELECT TO public
  USING (true);

DROP POLICY IF EXISTS "planos_manage" ON public.planos;
CREATE POLICY "planos_manage" ON public.planos
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));
