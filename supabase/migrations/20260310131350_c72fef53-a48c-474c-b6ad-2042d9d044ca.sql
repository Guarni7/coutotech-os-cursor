
-- Table: entradas_estoque (stock entries with supplier)
CREATE TABLE public.entradas_estoque (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid REFERENCES public.empresa(id) ON DELETE CASCADE,
  produto_id uuid REFERENCES public.produtos(id) ON DELETE CASCADE NOT NULL,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  quantidade integer NOT NULL DEFAULT 1,
  valor_compra numeric NOT NULL DEFAULT 0,
  data_compra date NOT NULL DEFAULT CURRENT_DATE,
  numero_nota text,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.entradas_estoque ENABLE ROW LEVEL SECURITY;

CREATE POLICY "entradas_estoque_tenant" ON public.entradas_estoque
  AS RESTRICTIVE FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- Table: movimentacoes_financeiras (financial transactions)
CREATE TABLE public.movimentacoes_financeiras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid REFERENCES public.empresa(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  categoria text NOT NULL DEFAULT 'outros',
  descricao text NOT NULL DEFAULT '',
  valor numeric NOT NULL DEFAULT 0,
  data timestamptz NOT NULL DEFAULT now(),
  referencia_tipo text, -- 'entrada_estoque', 'venda', 'os', 'manual'
  referencia_id uuid,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.movimentacoes_financeiras ENABLE ROW LEVEL SECURITY;

CREATE POLICY "movimentacoes_tenant" ON public.movimentacoes_financeiras
  AS RESTRICTIVE FOR ALL TO authenticated
  USING ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role))
  WITH CHECK ((empresa_id = get_user_empresa_id(auth.uid())) OR has_role(auth.uid(), 'super_admin'::app_role));

-- Add unique constraint on empresa.cnpj (only when not empty)
CREATE UNIQUE INDEX idx_empresa_cnpj_unique ON public.empresa (cnpj) WHERE cnpj IS NOT NULL AND cnpj <> '';
