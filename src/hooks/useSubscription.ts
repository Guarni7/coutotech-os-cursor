import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface SubscriptionInfo {
  planoNome: string | null;
  planoSlug: string | null;
  status: string | null; // 'teste_gratis' | 'ativo' | 'vencido' | 'cancelado'
  vencimento: string | null;
  diasRestantes: number | null;
  isExpired: boolean;
  isTrial: boolean;
  isNearExpiry: boolean; // 5 days or less
}

export function useSubscription(): SubscriptionInfo & { isLoading: boolean } {
  const { empresaId, isSuperAdmin } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["subscription", empresaId],
    enabled: !!empresaId && !isSuperAdmin,
    queryFn: async () => {
      const { data: empresa, error } = await supabase
        .from("empresa")
        .select("*")
        .eq("id", empresaId!)
        .maybeSingle();
      if (error || !empresa) return null;

      const emp = empresa as any;
      let planoNome: string | null = null;
      let planoSlug: string | null = null;
      if (emp.plano_id) {
        const { data: plano } = await supabase
          .from("planos")
          .select("nome, slug")
          .eq("id", emp.plano_id)
          .maybeSingle();
        planoNome = plano?.nome ?? null;
        planoSlug = plano?.slug ?? null;
      }

      const vencimento = emp.assinatura_vencimento as string | null;
      const status = emp.assinatura_status as string | null;
      let diasRestantes: number | null = null;
      let isExpired = false;
      let isNearExpiry = false;

      if (vencimento) {
        const now = new Date();
        const venc = new Date(vencimento);
        diasRestantes = Math.ceil((venc.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        isExpired = diasRestantes <= 0;
        isNearExpiry = diasRestantes > 0 && diasRestantes <= 5;
      }

      return {
        planoNome,
        planoSlug,
        status,
        vencimento,
        diasRestantes,
        isExpired,
        isTrial: status === "teste_gratis",
        isNearExpiry,
      };
    },
  });

  if (isSuperAdmin) {
    return {
      planoNome: null, planoSlug: null, status: null, vencimento: null,
      diasRestantes: null, isExpired: false, isTrial: false, isNearExpiry: false, isLoading: false,
    };
  }

  return {
    planoNome: data?.planoNome ?? null,
    planoSlug: data?.planoSlug ?? null,
    status: data?.status ?? null,
    vencimento: data?.vencimento ?? null,
    diasRestantes: data?.diasRestantes ?? null,
    isExpired: data?.isExpired ?? false,
    isTrial: data?.isTrial ?? false,
    isNearExpiry: data?.isNearExpiry ?? false,
    isLoading,
  };
}
