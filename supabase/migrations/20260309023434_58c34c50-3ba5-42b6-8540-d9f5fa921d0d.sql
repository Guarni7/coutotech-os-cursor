
ALTER TABLE public.licencas 
  ADD COLUMN IF NOT EXISTS tipo_licenca text NOT NULL DEFAULT 'anual',
  ADD COLUMN IF NOT EXISTS manutencao_valida_ate timestamp with time zone;

-- Update existing licenses: set manutencao_valida_ate = validade for non-vitalicia
UPDATE public.licencas 
SET manutencao_valida_ate = validade 
WHERE manutencao_valida_ate IS NULL;

-- Update the validation function to return maintenance info
CREATE OR REPLACE FUNCTION public.validar_licenca_publica(p_chave text, p_hostname text, p_machine_id text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  lic record;
BEGIN
  SELECT * INTO lic FROM public.licencas WHERE chave = p_chave LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN json_build_object('valid', false, 'error', 'Chave de licença não encontrada');
  END IF;

  IF lic.revogada THEN
    RETURN json_build_object('valid', false, 'error', 'Licença revogada');
  END IF;

  -- For non-vitalicia licenses, check expiry
  IF lic.tipo_licenca <> 'vitalicia' AND lic.validade < now() THEN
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
      'tipo_licenca', lic.tipo_licenca,
      'manutencao_valida_ate', lic.manutencao_valida_ate,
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
    'max_usuarios', lic.max_usuarios,
    'tipo_licenca', lic.tipo_licenca,
    'manutencao_valida_ate', lic.manutencao_valida_ate
  );
END;
$function$;
