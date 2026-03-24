import { AlertTriangle, Crown } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface LimitReachedAlertProps {
  resource: string;
  current: number;
  max: number;
}

export function LimitReachedAlert({ resource, current, max }: LimitReachedAlertProps) {
  const navigate = useNavigate();

  return (
    <Alert variant="destructive" className="border-destructive/30 bg-destructive/5">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle>Limite atingido</AlertTitle>
      <AlertDescription className="flex flex-col sm:flex-row sm:items-center gap-3">
        <span>
          Você atingiu o limite de {max} {resource} do seu plano ({current}/{max}).
          Faça upgrade para continuar.
        </span>
        <Button size="sm" variant="default" className="gap-1.5 shrink-0" onClick={() => navigate("/planos")}>
          <Crown className="h-3.5 w-3.5" />
          Fazer upgrade
        </Button>
      </AlertDescription>
    </Alert>
  );
}
