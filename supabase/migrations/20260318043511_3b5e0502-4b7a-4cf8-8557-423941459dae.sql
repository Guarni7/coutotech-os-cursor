
-- Audit log table
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid REFERENCES public.empresa(id) ON DELETE CASCADE,
  tabela text NOT NULL,
  registro_id uuid NOT NULL,
  acao text NOT NULL CHECK (acao IN ('INSERT', 'UPDATE', 'DELETE')),
  usuario_id uuid,
  usuario_nome text,
  usuario_email text,
  dados_anteriores jsonb,
  dados_novos jsonb,
  campos_alterados text[],
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast lookups
CREATE INDEX idx_audit_logs_empresa ON public.audit_logs(empresa_id);
CREATE INDEX idx_audit_logs_tabela_registro ON public.audit_logs(tabela, registro_id);
CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_usuario ON public.audit_logs(usuario_id);

-- Enable RLS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "audit_logs_select" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    empresa_id = get_user_empresa_id(auth.uid())
    OR has_role(auth.uid(), 'super_admin'::app_role)
  );

CREATE POLICY "audit_logs_insert" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    empresa_id = get_user_empresa_id(auth.uid())
    OR has_role(auth.uid(), 'super_admin'::app_role)
  );

-- Function to record audit log entry
CREATE OR REPLACE FUNCTION public.registrar_audit_log(
  _empresa_id uuid,
  _tabela text,
  _registro_id uuid,
  _acao text,
  _dados_anteriores jsonb DEFAULT NULL,
  _dados_novos jsonb DEFAULT NULL,
  _campos_alterados text[] DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _log_id uuid;
  _user_id uuid;
  _user_nome text;
  _user_email text;
BEGIN
  _user_id := auth.uid();
  
  IF _user_id IS NOT NULL THEN
    SELECT nome, email INTO _user_nome, _user_email
    FROM public.profiles
    WHERE id = _user_id;
  END IF;

  INSERT INTO public.audit_logs (
    empresa_id, tabela, registro_id, acao,
    usuario_id, usuario_nome, usuario_email,
    dados_anteriores, dados_novos, campos_alterados
  ) VALUES (
    _empresa_id, _tabela, _registro_id, _acao,
    _user_id, COALESCE(_user_nome, 'Sistema'), _user_email,
    _dados_anteriores, _dados_novos, _campos_alterados
  )
  RETURNING id INTO _log_id;

  RETURN _log_id;
END;
$$;
