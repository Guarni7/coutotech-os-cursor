
-- Add tipo_empresa to empresa table
ALTER TABLE public.empresa ADD COLUMN IF NOT EXISTS tipo_empresa text NOT NULL DEFAULT 'assistencia_tecnica';

-- Add status_entrega to vendas table
ALTER TABLE public.vendas ADD COLUMN IF NOT EXISTS status_entrega text NOT NULL DEFAULT 'nenhum';
