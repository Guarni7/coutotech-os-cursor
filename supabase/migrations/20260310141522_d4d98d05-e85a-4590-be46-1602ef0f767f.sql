
-- Drop the restrictive policy and recreate as permissive
DROP POLICY IF EXISTS "entradas_estoque_tenant" ON public.entradas_estoque;

CREATE POLICY "entradas_estoque_tenant"
ON public.entradas_estoque
FOR ALL
TO authenticated
USING (
  (empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role)
)
WITH CHECK (
  (empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role)
);
