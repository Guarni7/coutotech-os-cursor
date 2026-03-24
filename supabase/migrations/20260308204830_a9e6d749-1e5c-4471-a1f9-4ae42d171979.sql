
-- Modules available in the system
CREATE TABLE public.empresa_modulos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresa(id) ON DELETE CASCADE,
  modulo_slug text NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  nome_custom text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(empresa_id, modulo_slug)
);

ALTER TABLE public.empresa_modulos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "empresa_modulos_tenant" ON public.empresa_modulos AS RESTRICTIVE FOR ALL TO authenticated
  USING (empresa_id = get_user_empresa_id(auth.uid()) OR has_role(auth.uid(), 'super_admin'))
  WITH CHECK (empresa_id = get_user_empresa_id(auth.uid()) OR has_role(auth.uid(), 'super_admin'));

-- Custom nomenclatures per empresa
CREATE TABLE public.empresa_nomenclaturas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.empresa(id) ON DELETE CASCADE,
  termo_original text NOT NULL,
  termo_custom text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(empresa_id, termo_original)
);

ALTER TABLE public.empresa_nomenclaturas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "empresa_nomenclaturas_tenant" ON public.empresa_nomenclaturas AS RESTRICTIVE FOR ALL TO authenticated
  USING (empresa_id = get_user_empresa_id(auth.uid()) OR has_role(auth.uid(), 'super_admin'))
  WITH CHECK (empresa_id = get_user_empresa_id(auth.uid()) OR has_role(auth.uid(), 'super_admin'));

-- Function to seed default modules for a new empresa
CREATE OR REPLACE FUNCTION public.seed_empresa_modulos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.empresa_modulos (empresa_id, modulo_slug, ativo) VALUES
    (NEW.id, 'clientes', true),
    (NEW.id, 'fornecedores', true),
    (NEW.id, 'produtos', true),
    (NEW.id, 'servicos', true),
    (NEW.id, 'ordens', true),
    (NEW.id, 'agenda', true),
    (NEW.id, 'vendas', true),
    (NEW.id, 'relatorios', true);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_seed_empresa_modulos
  AFTER INSERT ON public.empresa
  FOR EACH ROW
  EXECUTE FUNCTION public.seed_empresa_modulos();
