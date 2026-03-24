/**
 * Hook that provides the current business type config + page-specific labels.
 * Use in any page to get adaptive titles, descriptions, and button labels.
 */
import { useMemo } from "react";
import { useEmpresa, normalizeTipoEmpresa } from "@/hooks/useEmpresa";
import { getConfigForTipo, getPageConfig, type PageConfig, type TipoEmpresaConfigEntry } from "@/config/tipoEmpresaConfig";
import type { TipoEmpresa } from "@/hooks/useEmpresa";

export function useTipoEmpresaConfig() {
  const { data: empresa } = useEmpresa();
  const tipoEmpresa = normalizeTipoEmpresa((empresa as any)?.tipo_empresa);
  const config = useMemo(() => getConfigForTipo(tipoEmpresa), [tipoEmpresa]);

  const page = (moduleKey: string): PageConfig => getPageConfig(tipoEmpresa, moduleKey);

  return {
    tipo: tipoEmpresa,
    config,
    page,
    labels: config.moduleLabels,
  };
}
