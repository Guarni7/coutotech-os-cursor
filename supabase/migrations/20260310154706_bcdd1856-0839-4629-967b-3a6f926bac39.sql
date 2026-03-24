
-- Add missing columns to movimentacoes_financeiras for full financial module
ALTER TABLE public.movimentacoes_financeiras
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pendente',
  ADD COLUMN IF NOT EXISTS origem text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS data_vencimento timestamp with time zone,
  ADD COLUMN IF NOT EXISTS data_pagamento timestamp with time zone,
  ADD COLUMN IF NOT EXISTS forma_pagamento text,
  ADD COLUMN IF NOT EXISTS cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL;
