
CREATE UNIQUE INDEX IF NOT EXISTS empresa_cnpj_unique 
  ON public.empresa (cnpj) 
  WHERE cnpj IS NOT NULL AND cnpj <> '';
