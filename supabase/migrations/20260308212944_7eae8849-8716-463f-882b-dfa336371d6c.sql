DROP POLICY IF EXISTS "empresa_nomenclaturas_tenant" ON public.empresa_nomenclaturas;

CREATE POLICY "empresa_nomenclaturas_tenant"
ON public.empresa_nomenclaturas
FOR ALL
TO authenticated
USING (
  (empresa_id = get_user_empresa_id(auth.uid())) 
  OR has_role(auth.uid(), 'super_admin'::app_role)
)
WITH CHECK (
  (empresa_id = get_user_empresa_id(auth.uid())) 
  OR has_role(auth.uid(), 'super_admin'::app_role)
);