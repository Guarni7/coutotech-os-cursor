import { useSubscription } from "@/hooks/useSubscription";
import { AlertTriangle, Clock, XCircle } from "lucide-react";

export function TrialBanner() {
  const { isTrial, isExpired, isNearExpiry, diasRestantes, planoNome, status } = useSubscription();

  if (!isTrial && !isExpired && !isNearExpiry) return null;

  if (isExpired) {
    return (
      <div className="bg-destructive text-destructive-foreground px-4 py-2.5 text-sm flex items-center justify-center gap-2 font-medium">
        <XCircle className="h-4 w-4 flex-shrink-0" />
        <span>
          {status === "teste_gratis"
            ? "Seu período de teste expirou."
            : "Sua assinatura está vencida."}{" "}
          O sistema está em modo somente leitura.
        </span>
      </div>
    );
  }

  if (isNearExpiry && !isTrial) {
    return (
      <div className="bg-warning text-warning-foreground px-4 py-2.5 text-sm flex items-center justify-center gap-2 font-medium">
        <AlertTriangle className="h-4 w-4 flex-shrink-0" />
        <span>
          Sua assinatura vence em {diasRestantes} dia{diasRestantes !== 1 ? "s" : ""}. Regularize para continuar usando o sistema.
        </span>
      </div>
    );
  }

  if (isTrial) {
    return (
      <div className="bg-primary/10 text-primary px-4 py-2.5 text-sm flex items-center justify-center gap-2 font-medium border-b border-primary/20">
        <Clock className="h-4 w-4 flex-shrink-0" />
        <span>
          Teste gratuito do plano {planoNome || "—"} – faltam {diasRestantes} dia{diasRestantes !== 1 ? "s" : ""}
        </span>
      </div>
    );
  }

  return null;
}
