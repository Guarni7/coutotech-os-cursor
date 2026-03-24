import { Crown, ClipboardList, Users, UserCog, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { usePlanLimits } from "@/hooks/usePlanLimits";

interface UsageBarProps {
  label: string;
  current: number;
  max: number | null;
  icon: React.ReactNode;
  suffix?: string;
}

const UsageBar = ({ label, current, max, icon, suffix = "usados" }: UsageBarProps) => {
  const unlimited = max === null || max === undefined;
  const percent = unlimited ? 0 : Math.min(100, (current / max) * 100);
  const isNearLimit = !unlimited && percent >= 80;
  const isAtLimit = !unlimited && percent >= 100;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          {icon}
          {label}
        </div>
        <span className={`text-xs font-mono font-bold ${isAtLimit ? "text-destructive" : isNearLimit ? "text-warning" : "text-muted-foreground"}`}>
          {unlimited ? `${current} / ∞` : `${current} / ${max}`}
        </span>
      </div>
      {!unlimited && (
        <Progress
          value={percent}
          className={`h-2 ${isAtLimit ? "[&>div]:bg-destructive" : isNearLimit ? "[&>div]:bg-warning" : ""}`}
        />
      )}
      {unlimited && (
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full w-full bg-success/30 rounded-full" />
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">
        {unlimited ? "Ilimitado no seu plano" : `${current} ${suffix}`}
      </p>
    </div>
  );
};

export function PlanUsageCard() {
  const navigate = useNavigate();
  const { limits, usage, isLoading, isUnlimited } = usePlanLimits();

  if (isLoading || !limits.planoNome) return null;

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-2 px-5 pt-5">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Crown className="h-4 w-4 text-warning" />
            Consumo do Plano {limits.planoNome}
          </CardTitle>
          <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={() => navigate("/meu-plano")}>
            Ver detalhes <ArrowRight className="h-3 w-3" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-5 pb-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <UsageBar
            label="Ordens de Serviço"
            current={usage.ordensMes}
            max={limits.maxOrdensMes}
            icon={<ClipboardList className="h-3.5 w-3.5 text-primary" />}
            suffix="usadas este mês"
          />
          <UsageBar
            label="Clientes"
            current={usage.clientes}
            max={limits.maxClientes}
            icon={<Users className="h-3.5 w-3.5 text-purple" />}
            suffix="cadastrados"
          />
          <UsageBar
            label="Usuários"
            current={usage.usuarios}
            max={limits.maxUsuarios}
            icon={<UserCog className="h-3.5 w-3.5 text-warning" />}
            suffix="cadastrados"
          />
        </div>
      </CardContent>
    </Card>
  );
}
