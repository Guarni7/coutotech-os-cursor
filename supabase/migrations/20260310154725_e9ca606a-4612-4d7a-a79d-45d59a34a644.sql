
-- Update seed function to include financeiro module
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
    (NEW.id, 'financeiro', true, 9),
    (NEW.id, 'relatorios', true, 10);
  RETURN NEW;
END;
$function$;

-- Add financeiro module for existing empresas that don't have it
INSERT INTO public.empresa_modulos (empresa_id, modulo_slug, ativo, posicao)
SELECT e.id, 'financeiro', true, 9
FROM public.empresa e
WHERE NOT EXISTS (
  SELECT 1 FROM public.empresa_modulos em
  WHERE em.empresa_id = e.id AND em.modulo_slug = 'financeiro'
);
