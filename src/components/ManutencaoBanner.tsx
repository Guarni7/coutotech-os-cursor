import { useLicense } from "@/hooks/useLicense";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { format } from "date-fns";

export function ManutencaoBanner() {
  const { selfHosted, isLicenseValid, licenseData, manutencaoVencida, manutencaoVencendoEm30Dias } = useLicense();

  if (!selfHosted || !isLicenseValid) return null;

  if (manutencaoVencida) {
    return (
      <div className="bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 flex items-start gap-3 text-sm">
        <ShieldAlert className="h-5 w-5 mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-semibold">Manutenção expirada</p>
          <p className="text-xs mt-0.5 opacity-80">
            Sua manutenção anual venceu{licenseData?.manutencao_valida_ate ? ` em ${format(new Date(licenseData.manutencao_valida_ate), "dd/MM/yyyy")}` : ""}. 
            O sistema continua funcionando normalmente, mas atualizações e suporte técnico estão indisponíveis. 
            Renove sua manutenção para voltar a receber atualizações e suporte.
          </p>
        </div>
      </div>
    );
  }

  if (manutencaoVencendoEm30Dias) {
    const diasRestantes = licenseData?.manutencao_valida_ate
      ? Math.ceil((new Date(licenseData.manutencao_valida_ate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : 0;

    return (
      <div className="bg-amber-50 border border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-800/50 dark:text-amber-200 px-4 py-3 flex items-start gap-3 text-sm">
        <AlertTriangle className="h-5 w-5 mt-0.5 flex-shrink-0" />
        <div>
          <p className="font-semibold">Manutenção prestes a vencer</p>
          <p className="text-xs mt-0.5 opacity-80">
            Sua manutenção anual vence em {diasRestantes} dia{diasRestantes !== 1 ? "s" : ""}
            {licenseData?.manutencao_valida_ate ? ` (${format(new Date(licenseData.manutencao_valida_ate), "dd/MM/yyyy")})` : ""}.
            Renove para continuar recebendo atualizações e suporte.
          </p>
        </div>
      </div>
    );
  }

  return null;
}
