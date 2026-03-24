
-- Fix empresa policies: drop RESTRICTIVE and recreate as PERMISSIVE
DROP POLICY IF EXISTS "empresa_select" ON public.empresa;
DROP POLICY IF EXISTS "empresa_update" ON public.empresa;
DROP POLICY IF EXISTS "empresa_insert" ON public.empresa;
DROP POLICY IF EXISTS "empresa_delete" ON public.empresa;

CREATE POLICY "empresa_select" ON public.empresa FOR SELECT TO authenticated
  USING ((id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "empresa_update" ON public.empresa FOR UPDATE TO authenticated
  USING ((id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "empresa_insert" ON public.empresa FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "empresa_delete" ON public.empresa FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'super_admin'::app_role));
