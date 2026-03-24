-- Drop the restrictive policy and recreate as permissive
DROP POLICY IF EXISTS "empresa_modulos_tenant" ON public.empresa_modulos;

CREATE POLICY "empresa_modulos_tenant"
ON public.empresa_modulos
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