
-- vendas.cliente_id -> SET NULL on delete
ALTER TABLE public.vendas DROP CONSTRAINT vendas_cliente_id_fkey;
ALTER TABLE public.vendas ADD CONSTRAINT vendas_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE SET NULL;

-- ordens_servico.cliente_id -> SET NULL on delete
ALTER TABLE public.ordens_servico DROP CONSTRAINT ordens_servico_cliente_id_fkey;
ALTER TABLE public.ordens_servico ADD CONSTRAINT ordens_servico_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE SET NULL;

-- agendamentos.cliente_id -> SET NULL on delete
ALTER TABLE public.agendamentos DROP CONSTRAINT agendamentos_cliente_id_fkey;
ALTER TABLE public.agendamentos ADD CONSTRAINT agendamentos_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE SET NULL;

-- movimentacoes_financeiras.cliente_id -> SET NULL on delete
ALTER TABLE public.movimentacoes_financeiras DROP CONSTRAINT movimentacoes_financeiras_cliente_id_fkey;
ALTER TABLE public.movimentacoes_financeiras ADD CONSTRAINT movimentacoes_financeiras_cliente_id_fkey FOREIGN KEY (cliente_id) REFERENCES public.clientes(id) ON DELETE SET NULL;
