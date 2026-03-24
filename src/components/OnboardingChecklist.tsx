import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";
import {
  CheckCircle2, Circle, ChevronDown, ChevronUp, Building2, Users, ClipboardList, LayoutGrid, Rocket, X, HelpCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface OnboardingStep {
  key: string;
  title: string;
  description: string;
  icon: React.ElementType;
  route: string;
  checkFn: () => Promise<boolean>;
}

export function OnboardingChecklist({ mode = "auto" }: { mode?: "auto" | "manual" }) {
  const { user, empresaId, isSuperAdmin } = useAuth();
  const { config, labels } = useTipoEmpresaConfig();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [collapsed, setCollapsed] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const clienteSingular = config.pageConfig?.clientes?.entitySingular || "Cliente";
  const ordemSingular = config.pageConfig?.ordens?.entitySingular || "Ordem de Serviço";

  const steps: OnboardingStep[] = [
    {
      key: "empresa",
      title: "Configure sua empresa",
      description: "Adicione logo, endereço e dados da empresa",
      icon: Building2,
      route: "/configuracoes",
      checkFn: async () => {
        if (!empresaId) return false;
        const { data } = await supabase.from("empresa").select("cnpj, telefone, endereco").eq("id", empresaId).maybeSingle();
        return !!(data && (data.cnpj || data.telefone || data.endereco));
      },
    },
    {
      key: "cliente",
      title: `Cadastre seu primeiro ${clienteSingular.toLowerCase()}`,
      description: `Adicione um ${clienteSingular.toLowerCase()} para começar`,
      icon: Users,
      route: "/clientes",
      checkFn: async () => {
        if (!empresaId) return false;
        const { count } = await supabase.from("clientes").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId);
        return (count || 0) > 0;
      },
    },
    {
      key: "ordem",
      title: `Crie sua primeira ${ordemSingular.toLowerCase()}`,
      description: `Registre uma ${ordemSingular.toLowerCase()}`,
      icon: ClipboardList,
      route: config.fluxoPrincipalRota || "/ordens",
      checkFn: async () => {
        if (!empresaId) return false;
        const [{ count: c1 }, { count: c2 }] = await Promise.all([
          supabase.from("ordens_servico").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId),
          supabase.from("vendas").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId),
        ]);
        return ((c1 || 0) + (c2 || 0)) > 0;
      },
    },
    {
      key: "modulos",
      title: "Conheça os módulos",
      description: "Explore o menu e ative/desative os módulos que precisa",
      icon: LayoutGrid,
      route: "/configuracoes",
      checkFn: async () => {
        // Considered done if user visited settings (tracked via preference)
        if (!user) return false;
        const { data } = await supabase
          .from("user_preferences")
          .select("value")
          .eq("user_id", user.id)
          .eq("key", "onboarding_modulos_visited")
          .maybeSingle();
        return data?.value === true;
      },
    },
  ];

  // Fetch completion status for each step
  const { data: completionMap = {}, isLoading } = useQuery({
    queryKey: ["onboarding_steps", empresaId, user?.id],
    enabled: !!user && !!empresaId,
    refetchInterval: 30000,
    queryFn: async () => {
      const results: Record<string, boolean> = {};
      await Promise.all(
        steps.map(async (s) => {
          results[s.key] = await s.checkFn();
        })
      );
      return results;
    },
  });

  // Check if onboarding was dismissed
  const { data: prefData } = useQuery({
    queryKey: ["onboarding_dismissed", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("user_preferences")
        .select("value")
        .eq("user_id", user!.id)
        .eq("key", "onboarding_dismissed")
        .maybeSingle();
      return data?.value === true;
    },
  });

  const dismissMutation = useMutation({
    mutationFn: async () => {
      await supabase.from("user_preferences").upsert(
        { user_id: user!.id, key: "onboarding_dismissed", value: true as any },
        { onConflict: "user_id,key" }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["onboarding_dismissed"] });
      setDismissed(true);
    },
  });

  const markModulosVisited = async () => {
    if (!user) return;
    await supabase.from("user_preferences").upsert(
      { user_id: user.id, key: "onboarding_modulos_visited", value: true as any },
      { onConflict: "user_id,key" }
    );
    queryClient.invalidateQueries({ queryKey: ["onboarding_steps"] });
  };

  const completedCount = Object.values(completionMap).filter(Boolean).length;
  const totalSteps = steps.length;
  const allDone = completedCount === totalSteps;
  const progress = (completedCount / totalSteps) * 100;

  // Auto mode: hide if dismissed or all done or super admin
  if (mode === "auto" && (isSuperAdmin || prefData || dismissed || allDone)) return null;
  // Manual mode: always show (for help button reopening)
  if (mode === "manual" && allDone) {
    return (
      <Card className="border-success/30 bg-success/5">
        <CardContent className="py-6 text-center">
          <Rocket className="h-8 w-8 text-success mx-auto mb-2" />
          <p className="font-semibold text-foreground">Tudo pronto! 🎉</p>
          <p className="text-sm text-muted-foreground mt-1">Você completou todos os passos iniciais.</p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) return null;

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-transparent to-transparent overflow-hidden">
      <CardHeader className="pb-2 px-5 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
              <Rocket className="h-4.5 w-4.5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold text-foreground">Primeiros Passos</CardTitle>
              <p className="text-xs text-muted-foreground">{completedCount} de {totalSteps} concluídos</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCollapsed(!collapsed)}>
              {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </Button>
            {mode === "auto" && (
              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => dismissMutation.mutate()}>
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        <Progress value={progress} className="h-1.5 mt-3" />
      </CardHeader>

      {!collapsed && (
        <CardContent className="px-5 pb-4 pt-2">
          <div className="space-y-2">
            {steps.map((step) => {
              const done = completionMap[step.key];
              return (
                <button
                  key={step.key}
                  onClick={() => {
                    if (step.key === "modulos") markModulosVisited();
                    navigate(step.route);
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all duration-200",
                    done
                      ? "bg-success/5 opacity-70"
                      : "hover:bg-accent/50 cursor-pointer"
                  )}
                >
                  {done ? (
                    <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground/40 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-sm font-medium", done ? "text-muted-foreground line-through" : "text-foreground")}>
                      {step.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{step.description}</p>
                  </div>
                  {!done && (
                    <span className="text-xs text-primary font-medium flex-shrink-0">Iniciar →</span>
                  )}
                </button>
              );
            })}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

/** Small button to reopen the checklist via a dialog/sheet */
export function OnboardingHelpButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => setOpen(!open)} title="Primeiros passos">
        <HelpCircle className="h-4.5 w-4.5" />
      </Button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-end p-4 pt-16">
          <div className="absolute inset-0 bg-background/30 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-sm animate-fade-in">
            <OnboardingChecklist mode="manual" />
            <Button variant="ghost" size="sm" className="absolute top-2 right-2 z-10" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
