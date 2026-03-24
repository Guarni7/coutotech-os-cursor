
DROP POLICY IF EXISTS "empresa_select" ON public.empresa;
DROP POLICY IF EXISTS "empresa_update" ON public.empresa;
DROP POLICY IF EXISTS "empresa_insert" ON public.empresa;
DROP POLICY IF EXISTS "empresa_delete" ON public.empresa;

CREATE POLICY "empresa_select" ON public.empresa
  AS PERMISSIVE FOR SELECT TO authenticated
  USING (id = get_user_empresa_id(auth.uid()) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "empresa_update" ON public.empresa
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING (id = get_user_empresa_id(auth.uid()) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "empresa_insert" ON public.empresa
  AS PERMISSIVE FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "empresa_delete" ON public.empresa
  AS PERMISSIVE FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'super_admin'::app_role));
