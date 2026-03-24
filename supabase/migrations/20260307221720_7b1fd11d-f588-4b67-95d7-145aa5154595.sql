ALTER TABLE public.ordens_servico
  ADD COLUMN desconto_tipo text DEFAULT 'valor',
  ADD COLUMN desconto_valor numeric DEFAULT 0;