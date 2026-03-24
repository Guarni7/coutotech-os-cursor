
ALTER TABLE public.ordens_servico
  ADD COLUMN IF NOT EXISTS numero_serie text,
  ADD COLUMN IF NOT EXISTS acessorios text,
  ADD COLUMN IF NOT EXISTS senha_equipamento text,
  ADD COLUMN IF NOT EXISTS diagnostico text,
  ADD COLUMN IF NOT EXISTS termo_garantia text DEFAULT 'Garantia de 90 dias para o serviço realizado, conforme previsto no Código de Defesa do Consumidor. A garantia não cobre mau uso, quedas, líquidos ou intervenção de terceiros.';
