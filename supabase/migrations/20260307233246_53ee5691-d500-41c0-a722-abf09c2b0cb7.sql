-- Remove old overload to avoid ambiguity
DROP FUNCTION IF EXISTS public.register_empresa(text, uuid, text, text);

-- Hardened and idempotent registration function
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
SET search_path = public
AS $$
DECLARE
  _empresa_id uuid;
  _is_first boolean;
  _plano_id uuid;
  _jwt_role text;
BEGIN
  -- Security gate for API calls (authenticated user must only provision self,
  -- unless super_admin). Internal DB calls (migrations) have no jwt role.
  _jwt_role := current_setting('request.jwt.claim.role', true);
  IF _jwt_role IS NOT NULL THEN
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'Authentication required';
    END IF;

    IF auth.uid() <> _user_id AND NOT public.has_role(auth.uid(), 'super_admin') THEN
      RAISE EXCEPTION 'Not allowed to provision another user';
    END IF;
  END IF;

  -- Idempotent behavior: if profile already exists, return existing empresa
  SELECT empresa_id INTO _empresa_id
  FROM public.profiles
  WHERE id = _user_id
  LIMIT 1;

  IF FOUND THEN
    RETURN _empresa_id;
  END IF;

  -- First ever user becomes super_admin and does not get tenant company
  SELECT NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) INTO _is_first;

  IF _is_first THEN
    INSERT INTO public.profiles (id, empresa_id, nome, email)
    VALUES (_user_id, NULL, COALESCE(NULLIF(_user_nome, ''), 'Super Admin'), _user_email);

    INSERT INTO public.user_roles (user_id, role)
    VALUES (_user_id, 'super_admin')
    ON CONFLICT (user_id, role) DO NOTHING;

    RETURN NULL;
  END IF;

  -- Plan lookup with fallback
  SELECT id INTO _plano_id FROM public.planos WHERE slug = _plano_slug LIMIT 1;
  IF _plano_id IS NULL THEN
    SELECT id INTO _plano_id FROM public.planos WHERE slug = 'basico' LIMIT 1;
  END IF;

  IF _plano_id IS NULL THEN
    RAISE EXCEPTION 'Nenhum plano disponível para cadastro';
  END IF;

  -- Create tenant company
  INSERT INTO public.empresa (
    nome,
    nome_fantasia,
    plano_id,
    telefone,
    cnpj,
    assinatura_status,
    assinatura_inicio,
    assinatura_vencimento,
    trial_dias
  )
  VALUES (
    COALESCE(NULLIF(_nome_empresa, ''), split_part(_user_email, '@', 1)),
    COALESCE(NULLIF(_nome_empresa, ''), split_part(_user_email, '@', 1)),
    _plano_id,
    NULLIF(_telefone, ''),
    NULLIF(_cnpj, ''),
    'teste_gratis',
    now(),
    now() + interval '14 days',
    14
  )
  RETURNING id INTO _empresa_id;

  -- Create profile + admin role
  INSERT INTO public.profiles (id, empresa_id, nome, email)
  VALUES (_user_id, _empresa_id, COALESCE(NULLIF(_user_nome, ''), split_part(_user_email, '@', 1)), _user_email)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN _empresa_id;
END;
$$;

-- Backfill users created in auth but missing profile/company
DO $$
DECLARE
  u RECORD;
BEGIN
  FOR u IN
    SELECT
      au.id,
      au.email,
      COALESCE(au.raw_user_meta_data->>'empresa_nome', split_part(au.email, '@', 1)) AS empresa_nome,
      COALESCE(au.raw_user_meta_data->>'nome', split_part(au.email, '@', 1)) AS nome,
      COALESCE(au.raw_user_meta_data->>'plano_slug', 'basico') AS plano_slug,
      COALESCE(au.raw_user_meta_data->>'telefone', '') AS telefone,
      COALESCE(au.raw_user_meta_data->>'cnpj', '') AS cnpj
    FROM auth.users au
    LEFT JOIN public.profiles p ON p.id = au.id
    WHERE p.id IS NULL
      AND au.email_confirmed_at IS NOT NULL
  LOOP
    PERFORM public.register_empresa(
      u.empresa_nome,
      u.id,
      u.email,
      u.nome,
      u.plano_slug,
      u.telefone,
      u.cnpj
    );
  END LOOP;
END $$;