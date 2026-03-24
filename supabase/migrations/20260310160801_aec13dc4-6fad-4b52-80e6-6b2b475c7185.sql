
-- Add financeiro module to existing empresas that don't have it yet
INSERT INTO public.empresa_modulos (empresa_id, modulo_slug, ativo, posicao)
SELECT e.id, 'financeiro', true, 9
FROM public.empresa e
WHERE NOT EXISTS (
  SELECT 1 FROM public.empresa_modulos em
  WHERE em.empresa_id = e.id AND em.modulo_slug = 'financeiro'
);
