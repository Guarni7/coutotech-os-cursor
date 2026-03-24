
-- First delete os_servicos that reference servicos from this company
DELETE FROM public.os_servicos WHERE servico_id IN (SELECT id FROM public.servicos WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70');
-- Delete os_produtos that reference produtos from this company
DELETE FROM public.os_produtos WHERE produto_id IN (SELECT id FROM public.produtos WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70');
-- Now delete remaining os items by ordem
DELETE FROM public.os_servicos WHERE ordem_id IN (SELECT id FROM public.ordens_servico WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70');
DELETE FROM public.os_produtos WHERE ordem_id IN (SELECT id FROM public.ordens_servico WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70');
DELETE FROM public.ordens_servico WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70';
DELETE FROM public.venda_itens WHERE venda_id IN (SELECT id FROM public.vendas WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70');
DELETE FROM public.vendas WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70';
DELETE FROM public.clientes WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70';
DELETE FROM public.fornecedores WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70';
DELETE FROM public.servicos WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70';
DELETE FROM public.produtos WHERE empresa_id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70';
DELETE FROM public.empresa WHERE id = 'c3a97a4a-c27d-42d9-8b9b-d12d0dc14e70';

-- Fix register_empresa function
CREATE OR REPLACE FUNCTION public.register_empresa(_nome_empresa text, _user_id uuid, _user_email text, _user_nome text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _empresa_id uuid;
  _is_first boolean;
  _basico_id uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id) THEN
    SELECT empresa_id INTO _empresa_id FROM public.profiles WHERE id = _user_id;
    RETURN _empresa_id;
  END IF;

  SELECT NOT EXISTS (SELECT 1 FROM public.profiles LIMIT 1) INTO _is_first;

  IF _is_first THEN
    INSERT INTO public.profiles (id, empresa_id, nome, email)
    VALUES (_user_id, NULL, _user_nome, _user_email);
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'super_admin');
    RETURN NULL;
  END IF;

  SELECT id INTO _basico_id FROM public.planos WHERE slug = 'basico' LIMIT 1;

  INSERT INTO public.empresa (nome, nome_fantasia, plano_id, assinatura_status, assinatura_inicio, assinatura_vencimento, trial_dias)
  VALUES (_nome_empresa, _nome_empresa, _basico_id, 'teste_gratis', now(), now() + interval '14 days', 14)
  RETURNING id INTO _empresa_id;

  INSERT INTO public.profiles (id, empresa_id, nome, email)
  VALUES (_user_id, _empresa_id, _user_nome, _user_email);

  INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, 'admin');

  RETURN _empresa_id;
END;
$function$;
