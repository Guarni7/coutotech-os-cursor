
-- Licenses table for self-hosted installations
CREATE TABLE public.licencas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chave text NOT NULL UNIQUE,
  cliente_nome text NOT NULL,
  cliente_email text,
  hostname text,
  machine_id text,
  ativada boolean NOT NULL DEFAULT false,
  ativada_em timestamp with time zone,
  validade timestamp with time zone NOT NULL,
  revogada boolean NOT NULL DEFAULT false,
  revogada_em timestamp with time zone,
  max_usuarios integer DEFAULT 5,
  observacoes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Only super_admin can manage licenses
ALTER TABLE public.licencas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "licencas_select" ON public.licencas
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "licencas_manage" ON public.licencas
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

-- Allow anon access for license validation endpoint (edge function uses service role, but the validation function needs public RPC)
CREATE OR REPLACE FUNCTION public.validar_licenca_publica(p_chave text, p_hostname text, p_machine_id text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  lic record;
  result json;
BEGIN
  SELECT * INTO lic FROM public.licencas WHERE chave = p_chave LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN json_build_object('valid', false, 'error', 'Chave de licença não encontrada');
  END IF;

  IF lic.revogada THEN
    RETURN json_build_object('valid', false, 'error', 'Licença revogada');
  END IF;

  IF lic.validade < now() THEN
    RETURN json_build_object('valid', false, 'error', 'Licença expirada');
  END IF;

  -- If not yet activated, activate and bind
  IF NOT lic.ativada THEN
    UPDATE public.licencas
    SET ativada = true,
        ativada_em = now(),
        hostname = p_hostname,
        machine_id = p_machine_id,
        updated_at = now()
    WHERE id = lic.id;
    
    RETURN json_build_object(
      'valid', true,
      'cliente_nome', lic.cliente_nome,
      'validade', lic.validade,
      'max_usuarios', lic.max_usuarios,
      'message', 'Licença ativada com sucesso'
    );
  END IF;

  -- If already activated, verify binding
  IF lic.hostname IS NOT NULL AND lic.hostname <> p_hostname THEN
    RETURN json_build_object('valid', false, 'error', 'Licença vinculada a outro servidor (' || lic.hostname || ')');
  END IF;

  IF lic.machine_id IS NOT NULL AND lic.machine_id <> '' AND lic.machine_id <> p_machine_id AND p_machine_id <> '' THEN
    RETURN json_build_object('valid', false, 'error', 'Licença vinculada a outra máquina');
  END IF;

  RETURN json_build_object(
    'valid', true,
    'cliente_nome', lic.cliente_nome,
    'validade', lic.validade,
    'max_usuarios', lic.max_usuarios
  );
END;
$$;
