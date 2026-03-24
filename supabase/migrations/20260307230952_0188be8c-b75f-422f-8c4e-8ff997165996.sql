
-- Update register_empresa to accept plano_slug from user metadata
CREATE OR REPLACE FUNCTION public.register_empresa(
  _nome_empresa text, 
  _user_id uuid, 
  _user_email text, 
  _user_nome text,
  _plano_slug text DEFAULT 'basico',
  _telefone text DEFAULT '',
  _cnpj text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _empresa_id uuid;
  _is_first boolean;
  _plano_id uuid;
BEGIN
  -- If profile already exists, return existing empresa_id
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id) THEN
    SELECT empresa_id INTO _empresa_id FROM public.profiles WHERE id = _user_id;
    RETURN _empresa_id;
  END IF;

  -- Check if this is the very first user (super_admin)
  SELECT NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) INTO _is_first;

  IF _is_first THEN
    INSERT INTO public.profiles (id, empresa_id, nome, email)
    VALUES (_user_id, NULL, _user_nome, _user_email);
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'super_admin');
    RETURN NULL;
  END IF;

  -- Find selected plan
  SELECT id INTO _plano_id FROM public.planos WHERE slug = _plano_slug LIMIT 1;
  -- Fallback to basico
  IF _plano_id IS NULL THEN
    SELECT id INTO _plano_id FROM public.planos WHERE slug = 'basico' LIMIT 1;
  END IF;

  -- Create empresa with trial
  INSERT INTO public.empresa (
    nome, nome_fantasia, plano_id, telefone, cnpj,
    assinatura_status, assinatura_inicio, assinatura_vencimento, trial_dias
  )
  VALUES (
    _nome_empresa, _nome_empresa, _plano_id, _telefone, _cnpj,
    'teste_gratis', now(), now() + interval '14 days', 14
  )
  RETURNING id INTO _empresa_id;

  -- Create profile
  INSERT INTO public.profiles (id, empresa_id, nome, email)
  VALUES (_user_id, _empresa_id, _user_nome, _user_email);

  -- Assign admin role
  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'admin');

  RETURN _empresa_id;
END;
$function$;
