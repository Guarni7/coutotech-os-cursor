
-- Add posicao column to empresa_modulos
ALTER TABLE public.empresa_modulos ADD COLUMN IF NOT EXISTS posicao integer NOT NULL DEFAULT 0;

-- Update existing rows with default positions based on slug order
UPDATE public.empresa_modulos SET posicao = CASE modulo_slug
  WHEN 'clientes' THEN 1
  WHEN 'fornecedores' THEN 2
  WHEN 'produtos' THEN 3
  WHEN 'servicos' THEN 4
  WHEN 'ordens' THEN 5
  WHEN 'agenda' THEN 6
  WHEN 'vendas' THEN 7
  WHEN 'relatorios' THEN 8
  ELSE 99
END WHERE posicao = 0;

-- Update seed trigger to include posicao
CREATE OR REPLACE FUNCTION public.seed_empresa_modulos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.empresa_modulos (empresa_id, modulo_slug, ativo, posicao) VALUES
    (NEW.id, 'clientes', true, 1),
    (NEW.id, 'fornecedores', true, 2),
    (NEW.id, 'produtos', true, 3),
    (NEW.id, 'servicos', true, 4),
    (NEW.id, 'ordens', true, 5),
    (NEW.id, 'agenda', true, 6),
    (NEW.id, 'vendas', true, 7),
    (NEW.id, 'relatorios', true, 8);
  RETURN NEW;
END;
$function$;
