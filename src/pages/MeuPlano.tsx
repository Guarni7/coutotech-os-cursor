import { Crown, ClipboardList, Users, UserCog, Check, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import { useSubscription } from "@/hooks/useSubscription";

const UsageRow = ({
  label, icon, current, max, suffix,
}: {
  label: string; icon: React.ReactNode; current: number; max: number | null; suffix: string;
}) => {
  const unlimited = max === null || max === undefined;
  const percent = unlimited ? 0 : Math.min(100, (current / max) * 100);
  const isNear = !unlimited && percent >= 80;
  const isAt = !unlimited && percent >= 100;

  return (
    <div className="flex items-center gap-4 py-4 border-b border-border/50 last:border-0">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-foreground">{label}</span>
          <span className={`text-sm font-mono font-bold ${isAt ? "text-destructive" : isNear ? "text-warning" : "text-foreground"}`}>
            {unlimited ? `${current}` : `${current} / ${max}`}
          </span>
        </div>
        {!unlimited ? (
          <Progress value={percent} className={`h-2.5 ${isAt ? "[&>div]:bg-destructive" : isNear ? "[&>div]:bg-warning" : ""}`} />
        ) : (
          <div className="h-2.5 rounded-full bg-success/20">
            <div className="h-full w-full bg-success/40 rounded-full" />
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          {unlimited ? "Ilimitado no seu plano" : `${current} ${suffix}`}
        </p>
      </div>
    </div>
  );
};

const MeuPlano = () => {
  const navigate = useNavigate();
  const { limits, usage, isLoading } = usePlanLimits();
  const sub = useSubscription();

  if (isLoading || sub.isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const statusLabel: Record<string, string> = {
    teste_gratis: "Teste Gratuito",
    ativo: "Ativo",
    ativa: "Ativo",
    vencido: "Vencido",
    cancelado: "Cancelado",
  };

  const statusColor = sub.isExpired
    ? "bg-destructive/10 text-destructive"
    : sub.isTrial
    ? "bg-warning/10 text-warning"
    : "bg-success/10 text-success";

  const features = [
    { label: `${limits.maxUsuarios ?? "∞"} usuários`, included: true },
    { label: `${limits.maxClientes ?? "∞"} clientes`, included: true },
    { label: `${limits.maxOrdensMes ?? "∞"} ordens/mês`, included: true },
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-md bg-warning/10 text-warning">
          <Crown className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Meu Plano</h1>
          <p className="text-sm text-muted-foreground">Acompanhe seu consumo e limites</p>
        </div>
      </div>

      {/* Plan info */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-foreground">Plano {limits.planoNome || "—"}</h2>
                <Badge variant="outline" className={statusColor}>
                  {statusLabel[sub.status || ""] || sub.status || "—"}
                </Badge>
              </div>
              {sub.diasRestantes !== null && (
                <p className="text-sm text-muted-foreground">
                  {sub.isExpired
                    ? "Seu plano expirou. Renove para continuar."
                    : `${sub.diasRestantes} dia${sub.diasRestantes !== 1 ? "s" : ""} restante${sub.diasRestantes !== 1 ? "s" : ""}`}
                </p>
              )}
              <div className="flex flex-wrap gap-3 mt-3">
                {features.map((f) => (
                  <span key={f.label} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-md">
                    <Check className="h-3 w-3 text-success" />
                    {f.label}
                  </span>
                ))}
              </div>
            </div>
            <Button className="gap-1.5 shrink-0" onClick={() => navigate("/planos")}>
              <Crown className="h-4 w-4" />
              {sub.isExpired ? "Renovar plano" : "Alterar plano"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Usage */}
      <Card>
        <CardHeader className="pb-0 px-6 pt-6">
          <CardTitle className="text-base font-semibold">Consumo Atual</CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <UsageRow
            label="Ordens de Serviço (este mês)"
            icon={<ClipboardList className="h-5 w-5 text-primary" />}
            current={usage.ordensMes}
            max={limits.maxOrdensMes}
            suffix="usadas este mês"
          />
          <UsageRow
            label="Clientes cadastrados"
            icon={<Users className="h-5 w-5 text-purple" />}
            current={usage.clientes}
            max={limits.maxClientes}
            suffix="cadastrados"
          />
          <UsageRow
            label="Usuários"
            icon={<UserCog className="h-5 w-5 text-warning" />}
            current={usage.usuarios}
            max={limits.maxUsuarios}
            suffix="cadastrados"
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default MeuPlano;
