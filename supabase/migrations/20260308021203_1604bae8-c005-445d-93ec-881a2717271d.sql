ALTER TABLE public.ordens_servico
  ADD COLUMN IF NOT EXISTS forma_pagamento text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS data_pagamento timestamp with time zone DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS faturado boolean NOT NULL DEFAULT false;