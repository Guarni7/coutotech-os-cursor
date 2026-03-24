import { AlertTriangle, Crown } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import { useAuth } from "@/contexts/AuthContext";

export function NearLimitAlert() {
  const navigate = useNavigate();
  const { limits, usage, isLoading, isUnlimited } = usePlanLimits();
  const { isSuperAdmin } = useAuth();

  if (isLoading || isSuperAdmin) return null;

  const warnings: string[] = [];

  const check = (label: string, current: number, max: number | null) => {
    if (max === null || max === undefined) return;
    const percent = (current / max) * 100;
    if (percent >= 80 && percent < 100) {
      warnings.push(`${label} (${current}/${max})`);
    }
  };

  check("Ordens de Serviço", usage.ordensMes, limits.maxOrdensMes);
  check("Clientes", usage.clientes, limits.maxClientes);
  check("Usuários", usage.usuarios, limits.maxUsuarios);

  if (warnings.length === 0) return null;

  return (
    <Alert className="border-warning/30 bg-warning/5">
      <AlertTriangle className="h-4 w-4 text-warning" />
      <AlertDescription className="flex flex-col sm:flex-row sm:items-center gap-3">
        <span className="text-sm">
          Você está próximo do limite: {warnings.join(", ")}. Considere fazer upgrade.
        </span>
        <Button size="sm" variant="outline" className="gap-1.5 shrink-0 border-warning/30 text-warning hover:bg-warning/10" onClick={() => navigate("/planos")}>
          <Crown className="h-3.5 w-3.5" />
          Ver planos
        </Button>
      </AlertDescription>
    </Alert>
  );
}
