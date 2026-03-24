
CREATE TABLE public.agendamentos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  empresa_id uuid REFERENCES public.empresa(id) ON DELETE CASCADE,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  cliente_nome text NOT NULL,
  cliente_telefone text,
  servico_id uuid REFERENCES public.servicos(id) ON DELETE SET NULL,
  servico_nome text NOT NULL DEFAULT '',
  ordem_id uuid REFERENCES public.ordens_servico(id) ON DELETE SET NULL,
  data date NOT NULL,
  horario time NOT NULL,
  tecnico text,
  status text NOT NULL DEFAULT 'pendente',
  observacoes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agendamentos_tenant" ON public.agendamentos
  AS RESTRICTIVE FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));
