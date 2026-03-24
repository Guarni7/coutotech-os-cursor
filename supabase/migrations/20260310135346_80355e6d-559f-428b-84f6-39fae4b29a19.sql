
-- Update seed trigger to include entradas_estoque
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
    (NEW.id, 'entradas_estoque', true, 8),
    (NEW.id, 'relatorios', true, 9);
  RETURN NEW;
END;
$function$;

-- Backfill: insert entradas_estoque for existing companies that don't have it
INSERT INTO public.empresa_modulos (empresa_id, modulo_slug, ativo, posicao)
SELECT e.id, 'entradas_estoque', true, 8
FROM public.empresa e
WHERE NOT EXISTS (
  SELECT 1 FROM public.empresa_modulos em
  WHERE em.empresa_id = e.id AND em.modulo_slug = 'entradas_estoque'
);

-- Fix relatorios position for companies that had it as 8
UPDATE public.empresa_modulos
SET posicao = 9
WHERE modulo_slug = 'relatorios' AND posicao = 8;
