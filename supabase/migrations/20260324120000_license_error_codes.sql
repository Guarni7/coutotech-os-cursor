-- Add stable error codes to license validation responses for clearer client UX.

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
    RETURN json_build_object(
      'valid', false,
      'code', 'LICENSE_NOT_FOUND',
      'error', 'Chave de licença não encontrada. Verifique se digitou corretamente.'
    );
  END IF;

  IF lic.revogada THEN
    RETURN json_build_object(
      'valid', false,
      'code', 'LICENSE_REVOKED',
      'error', 'Esta licença foi revogada. Entre em contato com o suporte.'
    );
  END IF;

  -- For non-vitalicia licenses, check expiry
  IF lic.tipo_licenca <> 'vitalicia' AND lic.validade < now() THEN
    RETURN json_build_object(
      'valid', false,
      'code', 'LICENSE_EXPIRED',
      'error', 'Esta licença está expirada. Renove a licença para continuar.'
    );
  END IF;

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

  IF lic.hostname IS NOT NULL AND lic.hostname <> p_hostname THEN
    RETURN json_build_object(
      'valid', false,
      'code', 'LICENSE_BOUND_OTHER_HOST',
      'error', 'Esta licença já está vinculada a outra instalação do sistema (outro servidor). Para usar aqui, solicite um reset da licença ao administrador.'
    );
  END IF;

  IF lic.machine_id IS NOT NULL AND lic.machine_id <> '' AND lic.machine_id <> p_machine_id AND p_machine_id <> '' THEN
    RETURN json_build_object(
      'valid', false,
      'code', 'LICENSE_BOUND_OTHER_MACHINE',
      'error', 'Esta licença já está ativa em outra máquina. Cada chave pode ser usada em um único hardware. Solicite ao administrador o desbloqueio ou uma nova licença.'
    );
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
