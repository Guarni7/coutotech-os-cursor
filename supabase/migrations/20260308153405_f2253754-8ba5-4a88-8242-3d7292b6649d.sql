ALTER TABLE public.ordens_servico 
  ADD COLUMN IF NOT EXISTS orcamento_status text DEFAULT 'pendente',
  ADD COLUMN IF NOT EXISTS orcamento_respondido_em timestamp with time zone;

CREATE OR REPLACE FUNCTION public.get_os_publica(p_numero text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result json;
BEGIN
  SELECT json_build_object(
    'id', os.id,
    'numero', os.numero,
    'status', os.status,
    'equipamento', os.equipamento,
    'marca', os.marca,
    'modelo', os.modelo,
    'defeito', os.defeito,
    'diagnostico', os.diagnostico,
    'observacoes', os.observacoes,
    'data_entrada', os.data_entrada,
    'previsao', os.previsao,
    'data_conclusao', os.data_conclusao,
    'tecnico', os.tecnico,
    'cliente_nome', os.cliente_nome,
    'valor', os.valor,
    'desconto_tipo', os.desconto_tipo,
    'desconto_valor', os.desconto_valor,
    'termo_garantia', os.termo_garantia,
    'orcamento_status', os.orcamento_status,
    'orcamento_respondido_em', os.orcamento_respondido_em,
    'empresa_id', os.empresa_id,
    'servicos', COALESCE((SELECT json_agg(json_build_object('nome', s.nome, 'preco', s.preco)) FROM os_servicos s WHERE s.ordem_id = os.id), '[]'::json),
    'produtos', COALESCE((SELECT json_agg(json_build_object('nome', p.nome, 'quantidade', p.quantidade, 'preco_unitario', p.preco_unitario)) FROM os_produtos p WHERE p.ordem_id = os.id), '[]'::json),
    'empresa', (SELECT json_build_object('nome', e.nome, 'nome_fantasia', e.nome_fantasia, 'telefone', e.telefone, 'celular', e.celular, 'logo_url', e.logo_url) FROM empresa e WHERE e.id = os.empresa_id)
  ) INTO result
  FROM ordens_servico os
  WHERE os.numero = p_numero
  LIMIT 1;

  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.responder_orcamento(p_numero text, p_aprovado boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE ordens_servico
  SET 
    orcamento_status = CASE WHEN p_aprovado THEN 'aprovado' ELSE 'reprovado' END,
    orcamento_respondido_em = now(),
    status = CASE WHEN p_aprovado THEN 'manutencao' ELSE 'finalizado' END
  WHERE numero = p_numero
    AND orcamento_status = 'pendente';
  
  RETURN FOUND;
END;
$$;