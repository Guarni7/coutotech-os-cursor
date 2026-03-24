
CREATE OR REPLACE FUNCTION public.register_empresa(
  _nome_empresa text,
  _user_id uuid,
  _user_email text,
  _user_nome text,
  _plano_slug text DEFAULT 'basico',
  _telefone text DEFAULT '',
  _cnpj text DEFAULT '',
  _tipo_empresa text DEFAULT 'assistencia_tecnica'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _empresa_id uuid;
  _is_first boolean;
  _plano_id uuid;
  _jwt_role text;
BEGIN
  _jwt_role := current_setting('request.jwt.claim.role', true);
  IF _jwt_role IS NOT NULL THEN
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'Authentication required';
    END IF;
    IF auth.uid() <> _user_id AND NOT public.has_role(auth.uid(), 'super_admin') THEN
      RAISE EXCEPTION 'Not allowed to provision another user';
    END IF;
  END IF;

  SELECT empresa_id INTO _empresa_id
  FROM public.profiles
  WHERE id = _user_id
  LIMIT 1;

  IF FOUND THEN
    RETURN _empresa_id;
  END IF;

  SELECT NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) INTO _is_first;

  IF _is_first THEN
    INSERT INTO public.profiles (id, empresa_id, nome, email)
    VALUES (_user_id, NULL, COALESCE(NULLIF(_user_nome, ''), 'Super Admin'), _user_email);

    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, 'super_admin')
    ON CONFLICT (user_id, role) DO NOTHING;

    RETURN NULL;
  END IF;

  SELECT id INTO _plano_id FROM public.planos WHERE slug = _plano_slug LIMIT 1;
  IF _plano_id IS NULL THEN
    SELECT id INTO _plano_id FROM public.planos WHERE slug = 'basico' LIMIT 1;
  END IF;

  IF _plano_id IS NULL THEN
    RAISE EXCEPTION 'Nenhum plano disponível para cadastro';
  END IF;

  INSERT INTO public.empresa (
    nome, nome_fantasia, plano_id, telefone, cnpj,
    assinatura_status, assinatura_inicio, assinatura_vencimento, trial_dias,
    tipo_empresa
  )
  VALUES (
    COALESCE(NULLIF(_nome_empresa, ''), split_part(_user_email, '@', 1)),
    COALESCE(NULLIF(_nome_empresa, ''), split_part(_user_email, '@', 1)),
    _plano_id,
    NULLIF(_telefone, ''),
    NULLIF(_cnpj, ''),
    'teste_gratis', now(), now() + interval '14 days', 14,
    COALESCE(NULLIF(_tipo_empresa, ''), 'assistencia_tecnica')
  )
  RETURNING id INTO _empresa_id;

  INSERT INTO public.profiles (id, empresa_id, nome, email)
  VALUES (_user_id, _empresa_id, COALESCE(NULLIF(_user_nome, ''), split_part(_user_email, '@', 1)), _user_email)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN _empresa_id;
END;
$$;
