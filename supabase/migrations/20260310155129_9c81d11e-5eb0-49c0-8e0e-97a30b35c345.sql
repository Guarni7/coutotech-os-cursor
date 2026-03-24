
-- Fix movimentacoes_financeiras policy to be PERMISSIVE
DROP POLICY IF EXISTS "movimentacoes_tenant" ON public.movimentacoes_financeiras;
CREATE POLICY "movimentacoes_tenant" ON public.movimentacoes_financeiras FOR ALL TO authenticated
USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));
