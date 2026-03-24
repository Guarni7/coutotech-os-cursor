import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { usePlanLimits } from "@/hooks/usePlanLimits";

export type NotificationType = "warning" | "danger" | "info" | "success";

export interface SystemNotification {
  id: string;
  title: string;
  description: string;
  type: NotificationType;
  icon: "clock" | "alert-triangle" | "package" | "clipboard" | "users" | "credit-card" | "trending-up" | "calendar";
}

export function useNotifications() {
  const { empresaId, isSuperAdmin } = useAuth();
  const sub = useSubscription();
  const plan = usePlanLimits();

  // Fetch additional data for notifications
  const { data: extraData } = useQuery({
    queryKey: ["notifications-data", empresaId],
    enabled: !!empresaId && !isSuperAdmin,
    refetchInterval: 60_000, // refresh every minute
    queryFn: async () => {
      const now = new Date();

      const [pendingOsRes, lowStockRes, overdueOsRes, agendaHojeRes] = await Promise.all([
        // OS awaiting approval
        supabase
          .from("ordens_servico")
          .select("id", { count: "exact", head: true })
          .eq("orcamento_status", "pendente")
          .in("status", ["recebido", "analise", "aguardando_aprovacao"]),
        // Low stock products
        supabase
          .from("produtos")
          .select("id, nome, estoque, estoque_minimo")
          .not("estoque", "is", null)
          .not("estoque_minimo", "is", null),
        // Overdue OS (has previsao in the past, not finalized)
        supabase
          .from("ordens_servico")
          .select("id", { count: "exact", head: true })
          .lt("previsao", now.toISOString())
          .not("status", "in", '("finalizado","entregue")'),
        // Today's appointments
        supabase
          .from("agendamentos")
          .select("id", { count: "exact", head: true })
          .eq("data", now.toISOString().split("T")[0])
          .neq("status", "cancelado"),
      ]);

      // Filter low stock client-side
      const lowStockItems = (lowStockRes.data || []).filter(
        (p: any) => p.estoque !== null && p.estoque_minimo !== null && p.estoque <= p.estoque_minimo
      );

      return {
        pendingApproval: pendingOsRes.count ?? 0,
        lowStockCount: lowStockItems.length,
        lowStockNames: lowStockItems.slice(0, 3).map((p: any) => p.nome),
        overdueOs: overdueOsRes.count ?? 0,
        agendaHoje: agendaHojeRes.count ?? 0,
      };
    },
  });

  const notifications = useMemo(() => {
    if (isSuperAdmin) return [];
    const items: SystemNotification[] = [];

    // 1. Subscription alerts (highest priority)
    if (sub.isExpired) {
      items.push({
        id: "sub-expired",
        title: "Assinatura vencida",
        description: "Seu plano expirou. Renove para continuar usando o sistema sem restrições.",
        type: "danger",
        icon: "credit-card",
      });
    } else if (sub.isTrial && sub.diasRestantes !== null && sub.diasRestantes <= 3) {
      items.push({
        id: "trial-ending",
        title: `Teste grátis acaba em ${sub.diasRestantes} dia${sub.diasRestantes !== 1 ? "s" : ""}`,
        description: "Escolha um plano para não perder acesso ao sistema.",
        type: "warning",
        icon: "clock",
      });
    } else if (sub.isNearExpiry && sub.diasRestantes !== null) {
      items.push({
        id: "sub-near-expiry",
        title: `Assinatura vence em ${sub.diasRestantes} dia${sub.diasRestantes !== 1 ? "s" : ""}`,
        description: "Renove seu plano para garantir continuidade.",
        type: "warning",
        icon: "clock",
      });
    }

    // 2. Plan limits near capacity (>=80%)
    if (!plan.isLoading) {
      const pctClientes = plan.getUsagePercent("clientes");
      const pctOrdens = plan.getUsagePercent("ordens");
      const pctUsuarios = plan.getUsagePercent("usuarios");

      if (pctClientes >= 100) {
        items.push({
          id: "limit-clientes-full",
          title: "Limite de clientes atingido",
          description: `Você atingiu ${plan.usage.clientes}/${plan.limits.maxClientes} clientes. Faça upgrade para cadastrar mais.`,
          type: "danger",
          icon: "users",
        });
      } else if (pctClientes >= 80) {
        items.push({
          id: "limit-clientes-near",
          title: "Clientes próximo do limite",
          description: `${plan.usage.clientes}/${plan.limits.maxClientes} clientes cadastrados (${Math.round(pctClientes)}%).`,
          type: "warning",
          icon: "users",
        });
      }

      if (pctOrdens >= 100) {
        items.push({
          id: "limit-ordens-full",
          title: "Limite de OS no mês atingido",
          description: `Você atingiu ${plan.usage.ordensMes}/${plan.limits.maxOrdensMes} OS este mês.`,
          type: "danger",
          icon: "clipboard",
        });
      } else if (pctOrdens >= 80) {
        items.push({
          id: "limit-ordens-near",
          title: "OS próximo do limite mensal",
          description: `${plan.usage.ordensMes}/${plan.limits.maxOrdensMes} OS este mês (${Math.round(pctOrdens)}%).`,
          type: "warning",
          icon: "clipboard",
        });
      }

      if (pctUsuarios >= 100) {
        items.push({
          id: "limit-usuarios-full",
          title: "Limite de usuários atingido",
          description: `Todas as vagas de usuário estão ocupadas.`,
          type: "danger",
          icon: "users",
        });
      }
    }

    // 3. Operational notifications
    if (extraData) {
      if (extraData.overdueOs > 0) {
        items.push({
          id: "overdue-os",
          title: `${extraData.overdueOs} OS atrasada${extraData.overdueOs > 1 ? "s" : ""}`,
          description: "Existem ordens com previsão vencida que precisam de atenção.",
          type: "warning",
          icon: "alert-triangle",
        });
      }

      if (extraData.pendingApproval > 0) {
        items.push({
          id: "pending-approval",
          title: `${extraData.pendingApproval} orçamento${extraData.pendingApproval > 1 ? "s" : ""} pendente${extraData.pendingApproval > 1 ? "s" : ""}`,
          description: "Aguardando aprovação do cliente.",
          type: "info",
          icon: "clipboard",
        });
      }

      if (extraData.lowStockCount > 0) {
        const nomes = extraData.lowStockNames.join(", ");
        const extra = extraData.lowStockCount > 3 ? ` e mais ${extraData.lowStockCount - 3}` : "";
        items.push({
          id: "low-stock",
          title: `${extraData.lowStockCount} produto${extraData.lowStockCount > 1 ? "s" : ""} com estoque baixo`,
          description: `${nomes}${extra}`,
          type: "warning",
          icon: "package",
        });
      }

      if (extraData.agendaHoje > 0) {
        items.push({
          id: "agenda-hoje",
          title: `${extraData.agendaHoje} agendamento${extraData.agendaHoje > 1 ? "s" : ""} para hoje`,
          description: "Confira sua agenda do dia.",
          type: "info",
          icon: "calendar",
        });
      }
    }

    return items;
  }, [sub, plan, extraData, isSuperAdmin]);

  const dangerCount = notifications.filter((n) => n.type === "danger").length;
  const warningCount = notifications.filter((n) => n.type === "warning").length;

  return {
    notifications,
    totalCount: notifications.length,
    dangerCount,
    warningCount,
    hasUrgent: dangerCount > 0,
  };
}
