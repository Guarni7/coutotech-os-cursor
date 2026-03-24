
DROP POLICY "agendamentos_tenant" ON public.agendamentos;

CREATE POLICY "agendamentos_tenant" ON public.agendamentos
  FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));
