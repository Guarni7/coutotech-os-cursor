import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";

export type OrdemServico = Tables<"ordens_servico">;
export type OsServico = Tables<"os_servicos">;
export type OsProduto = Tables<"os_produtos">;

export function useOrdens(empresaId?: string | null) {
  return useQuery({
    queryKey: ["ordens_servico", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ordens_servico")
        .select("*")
        .eq("empresa_id", empresaId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useOrdemDetalhes(ordemId: string | null) {
  return useQuery({
    queryKey: ["ordem_detalhes", ordemId],
    enabled: !!ordemId,
    queryFn: async () => {
      const { data: ordem, error: ordemErr } = await supabase
        .from("ordens_servico")
        .select("*")
        .eq("id", ordemId!)
        .maybeSingle();
      if (ordemErr) throw ordemErr;

      const emptySingle = { data: null as { telefone?: string | null } | null, error: null as any };

      const clientePromise = ordem?.cliente_id
        ? supabase.from("clientes").select("telefone").eq("id", ordem.cliente_id).maybeSingle()
        : ordem?.cliente_nome
          ? supabase
              .from("clientes")
              .select("telefone")
              .eq("empresa_id", ordem.empresa_id)
              .ilike("nome", ordem.cliente_nome)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle()
          : Promise.resolve(emptySingle);

      const [servicosRes, produtosRes, clienteRes] = await Promise.all([
        supabase.from("os_servicos").select("*").eq("ordem_id", ordemId!),
        supabase.from("os_produtos").select("*").eq("ordem_id", ordemId!),
        clientePromise,
      ]);
      if (servicosRes.error) throw servicosRes.error;
      if (produtosRes.error) throw produtosRes.error;
      if (clienteRes.error) throw clienteRes.error;

      // Calculate product cost from catalog (preco_custo)
      let produtosCusto = 0;
      const osProdutos = produtosRes.data || [];
      if (osProdutos.length > 0) {
        const produtoIds = osProdutos
          .map((p: any) => p.produto_id)
          .filter(Boolean);
        if (produtoIds.length > 0) {
          const { data: catalogProducts } = await supabase
            .from("produtos")
            .select("id, preco_custo")
            .in("id", produtoIds);
          const costMap = new Map((catalogProducts || []).map((p: any) => [p.id, Number(p.preco_custo || 0)]));
          produtosCusto = osProdutos.reduce((sum: number, p: any) => {
            const custo = costMap.get(p.produto_id) || 0;
            return sum + custo * (p.quantidade || 1);
          }, 0);
        }
      }

      return {
        ordem,
        servicos: servicosRes.data || [],
        produtos: osProdutos,
        clienteTelefone: clienteRes.data?.telefone || null,
        produtosCusto,
      };
    },
  });
}

export function useCreateOrdem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      ordem: TablesInsert<"ordens_servico">;
      servicos: { servico_id?: string; nome: string; preco: number }[];
      produtos: { produto_id?: string; nome: string; quantidade: number; preco_unitario: number }[];
    }) => {
      const { data: os, error } = await supabase
        .from("ordens_servico")
        .insert(params.ordem)
        .select()
        .single();
      if (error) throw error;

      if (params.servicos.length > 0) {
        const { error: se } = await supabase.from("os_servicos").insert(
          params.servicos.map((s) => ({ ordem_id: os.id, ...s }))
        );
        if (se) throw se;
      }
      if (params.produtos.length > 0) {
        const { error: pe } = await supabase.from("os_produtos").insert(
          params.produtos.map((p) => ({ ordem_id: os.id, ...p }))
        );
        if (pe) throw pe;
      }
      return os;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ordens_servico"] }),
  });
}

export function useUpdateOrdem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      id: string;
      ordem: TablesUpdate<"ordens_servico">;
      servicos: { servico_id?: string; nome: string; preco: number }[];
      produtos: { produto_id?: string; nome: string; quantidade: number; preco_unitario: number }[];
    }) => {
      const { error } = await supabase.from("ordens_servico").update(params.ordem).eq("id", params.id);
      if (error) throw error;

      // Replace related items
      await supabase.from("os_servicos").delete().eq("ordem_id", params.id);
      await supabase.from("os_produtos").delete().eq("ordem_id", params.id);

      if (params.servicos.length > 0) {
        await supabase.from("os_servicos").insert(params.servicos.map((s) => ({ ordem_id: params.id, ...s })));
      }
      if (params.produtos.length > 0) {
        await supabase.from("os_produtos").insert(params.produtos.map((p) => ({ ordem_id: params.id, ...p })));
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ordens_servico"] });
      qc.invalidateQueries({ queryKey: ["ordem_detalhes"] });
    },
  });
}

export function useDeleteOrdem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ordens_servico").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ordens_servico"] }),
  });
}

export function useFaturarOrdem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      ordemId: string;
      formaPagamento: string;
      empresaId: string | null;
      clienteId: string | null;
      clienteNome: string;
      valor: number;
    }) => {
      // 1. Mark OS as paid
      const { error: osErr } = await supabase
        .from("ordens_servico")
        .update({
          faturado: true,
          forma_pagamento: params.formaPagamento,
          data_pagamento: new Date().toISOString(),
          status: "finalizado",
        } as any)
        .eq("id", params.ordemId);
      if (osErr) throw osErr;

      // 2. Create a venda record
      const numero = `VD-${Date.now().toString().slice(-6)}`;
      const { data: venda, error: vendaErr } = await supabase
        .from("vendas")
        .insert({
          numero,
          cliente_id: params.clienteId,
          cliente_nome: params.clienteNome,
          total: params.valor,
          pagamento: params.formaPagamento,
          status: "paga",
          empresa_id: params.empresaId,
        })
        .select()
        .single();
      if (vendaErr) throw vendaErr;

      // 3. Generate financial record (receita) for OS billing
      if (params.empresaId && params.valor > 0) {
        await supabase.from("movimentacoes_financeiras").insert({
          empresa_id: params.empresaId,
          tipo: "receita",
          categoria: "servico_prestado",
          descricao: `Faturamento OS - ${params.clienteNome}`,
          valor: params.valor,
          data: new Date().toISOString(),
          status: "pago",
          origem: "os_faturamento",
          forma_pagamento: params.formaPagamento,
          data_pagamento: new Date().toISOString(),
          referencia_tipo: "ordem_servico",
          referencia_id: params.ordemId,
          cliente_id: params.clienteId,
        } as any);
      }

      return venda;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ordens_servico"] });
      qc.invalidateQueries({ queryKey: ["ordem_detalhes"] });
      qc.invalidateQueries({ queryKey: ["vendas"] });
      qc.invalidateQueries({ queryKey: ["movimentacoes_financeiras"] });
    },
  });
}

export function useClientes(search?: string, empresaId?: string | null) {
  return useQuery({
    queryKey: ["clientes", search, empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      let q = supabase.from("clientes").select("*").eq("empresa_id", empresaId!).order("nome");
      if (search && search.length > 0) {
        q = q.ilike("nome", `%${search}%`);
      }
      const { data, error } = await q.limit(20);
      if (error) throw error;
      return data;
    },
  });
}

export function useProdutos(search?: string, empresaId?: string | null) {
  return useQuery({
    queryKey: ["produtos", search, empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      let q = supabase.from("produtos").select("*").eq("empresa_id", empresaId!).order("nome");
      if (search && search.length > 0) {
        q = q.ilike("nome", `%${search}%`);
      }
      const { data, error } = await q.limit(20);
      if (error) throw error;
      return data;
    },
  });
}

export function useServicos(search?: string, empresaId?: string | null) {
  return useQuery({
    queryKey: ["servicos", search, empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      let q = supabase.from("servicos").select("*").eq("empresa_id", empresaId!).order("nome");
      if (search && search.length > 0) {
        q = q.ilike("nome", `%${search}%`);
      }
      const { data, error } = await q.limit(20);
      if (error) throw error;
      return data;
    },
  });
}
