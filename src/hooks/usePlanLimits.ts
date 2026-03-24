import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface PlanLimits {
  maxUsuarios: number | null;
  maxClientes: number | null;
  maxOrdensMes: number | null;
  maxOrcamentosMes: number | null; // same as ordens for now
  planoNome: string | null;
  planoSlug: string | null;
}

export interface PlanUsage {
  usuarios: number;
  clientes: number;
  ordensMes: number;
  orcamentosMes: number; // future - for now uses vendas count
}

export interface PlanLimitInfo {
  limits: PlanLimits;
  usage: PlanUsage;
  isLoading: boolean;
  canCreateCliente: boolean;
  canCreateOrdem: boolean;
  canCreateOrcamento: boolean;
  canCreateUsuario: boolean;
  isUnlimited: (field: "clientes" | "ordens" | "orcamentos" | "usuarios") => boolean;
  getUsagePercent: (field: "clientes" | "ordens" | "orcamentos" | "usuarios") => number;
}

export function usePlanLimits(): PlanLimitInfo {
  const { empresaId, isSuperAdmin } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["plan-limits", empresaId],
    enabled: !!empresaId && !isSuperAdmin,
    queryFn: async () => {
      // Get empresa with plano
      const { data: empresa } = await supabase
        .from("empresa")
        .select("plano_id")
        .eq("id", empresaId!)
        .maybeSingle();

      if (!empresa?.plano_id) return null;

      const { data: plano } = await supabase
        .from("planos")
        .select("nome, slug, max_usuarios, max_clientes, max_ordens_mes")
        .eq("id", empresa.plano_id)
        .maybeSingle();

      if (!plano) return null;

      // Count current usage
      const [clientesRes, ordensRes, vendasRes, usuariosRes] = await Promise.all([
        supabase.from("clientes").select("id", { count: "exact", head: true }),
        // Orders this month
        supabase.from("ordens_servico").select("id", { count: "exact", head: true })
          .gte("created_at", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
        // Vendas this month (as orçamentos proxy)
        supabase.from("vendas").select("id", { count: "exact", head: true })
          .gte("created_at", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()),
        // Users in this empresa
        supabase.from("profiles").select("id", { count: "exact", head: true })
          .eq("empresa_id", empresaId!),
      ]);

      const toNull = (v: number | null) => (v === null || v === undefined || v < 0) ? null : v;

      return {
        limits: {
          maxUsuarios: toNull(plano.max_usuarios),
          maxClientes: toNull(plano.max_clientes),
          maxOrdensMes: toNull(plano.max_ordens_mes),
          maxOrcamentosMes: toNull(plano.max_ordens_mes), // same limit
          planoNome: plano.nome,
          planoSlug: plano.slug,
        },
        usage: {
          usuarios: usuariosRes.count ?? 0,
          clientes: clientesRes.count ?? 0,
          ordensMes: ordensRes.count ?? 0,
          orcamentosMes: vendasRes.count ?? 0,
        },
      };
    },
    staleTime: 30_000,
  });

  const limits: PlanLimits = data?.limits ?? {
    maxUsuarios: null, maxClientes: null, maxOrdensMes: null,
    maxOrcamentosMes: null, planoNome: null, planoSlug: null,
  };
  const usage: PlanUsage = data?.usage ?? { usuarios: 0, clientes: 0, ordensMes: 0, orcamentosMes: 0 };

  const isUnlimited = (field: "clientes" | "ordens" | "orcamentos" | "usuarios") => {
    if (isSuperAdmin) return true;
    const map = { clientes: limits.maxClientes, ordens: limits.maxOrdensMes, orcamentos: limits.maxOrcamentosMes, usuarios: limits.maxUsuarios };
    return map[field] === null || map[field] === undefined;
  };

  const canCreate = (max: number | null, current: number) => {
    if (isSuperAdmin) return true;
    if (max === null || max === undefined) return true;
    return current < max;
  };

  const getUsagePercent = (field: "clientes" | "ordens" | "orcamentos" | "usuarios") => {
    const map = {
      clientes: { max: limits.maxClientes, cur: usage.clientes },
      ordens: { max: limits.maxOrdensMes, cur: usage.ordensMes },
      orcamentos: { max: limits.maxOrcamentosMes, cur: usage.orcamentosMes },
      usuarios: { max: limits.maxUsuarios, cur: usage.usuarios },
    };
    const { max, cur } = map[field];
    if (!max) return 0;
    return Math.min(100, (cur / max) * 100);
  };

  return {
    limits,
    usage,
    isLoading,
    canCreateCliente: canCreate(limits.maxClientes, usage.clientes),
    canCreateOrdem: canCreate(limits.maxOrdensMes, usage.ordensMes),
    canCreateOrcamento: canCreate(limits.maxOrcamentosMes, usage.orcamentosMes),
    canCreateUsuario: canCreate(limits.maxUsuarios, usage.usuarios),
    isUnlimited,
    getUsagePercent,
  };
}
