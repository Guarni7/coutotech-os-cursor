import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface EmpresaModulo {
  id: string;
  empresa_id: string;
  modulo_slug: string;
  ativo: boolean;
  nome_custom: string | null;
  posicao: number;
}

export type ModuloCategoria = "cadastros" | "operacoes" | "financeiro" | "gestao";

export const MODULE_CATEGORIES: { key: ModuloCategoria; label: string }[] = [
  { key: "cadastros", label: "Cadastros" },
  { key: "operacoes", label: "Operações" },
  { key: "financeiro", label: "Financeiro" },
  { key: "gestao", label: "Gestão" },
];

const DEFAULT_MODULES = [
  { slug: "clientes", label: "Clientes", icon: "Users", defaultPos: 1, categoria: "cadastros" as ModuloCategoria },
  { slug: "fornecedores", label: "Fornecedores", icon: "Truck", defaultPos: 2, categoria: "cadastros" as ModuloCategoria },
  { slug: "produtos", label: "Produtos", icon: "Package", defaultPos: 3, categoria: "cadastros" as ModuloCategoria },
  { slug: "servicos", label: "Serviços", icon: "Wrench", defaultPos: 4, categoria: "cadastros" as ModuloCategoria },
  { slug: "entradas_estoque", label: "Entradas de Estoque", icon: "PackagePlus", defaultPos: 5, categoria: "operacoes" as ModuloCategoria },
  { slug: "ordens", label: "Ordens de Serviço", icon: "ClipboardList", defaultPos: 6, categoria: "operacoes" as ModuloCategoria },
  { slug: "vendas", label: "Vendas", icon: "ShoppingCart", defaultPos: 7, categoria: "operacoes" as ModuloCategoria },
  { slug: "agenda", label: "Agenda", icon: "CalendarDays", defaultPos: 8, categoria: "operacoes" as ModuloCategoria },
  { slug: "financeiro", label: "Financeiro", icon: "DollarSign", defaultPos: 9, categoria: "financeiro" as ModuloCategoria },
  { slug: "relatorios", label: "Relatórios", icon: "BarChart3", defaultPos: 10, categoria: "gestao" as ModuloCategoria },
  { slug: "log_atividades", label: "Log de Atividades", icon: "History", defaultPos: 11, categoria: "gestao" as ModuloCategoria },
];

export { DEFAULT_MODULES };

export function useModulos() {
  const { empresaId, loading } = useAuth();

  const query = useQuery({
    queryKey: ["empresa_modulos", empresaId],
    enabled: !loading && !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("empresa_modulos")
        .select("*")
        .eq("empresa_id", empresaId!)
        .order("posicao" as any, { ascending: true });
      if (error) throw error;
      return (data || []) as EmpresaModulo[];
    },
  });

  const isModuloAtivo = (slug: string): boolean => {
    if (!empresaId || query.isLoading || !query.data) return true;
    if (query.data.length === 0) return true;
    const mod = query.data.find((m) => m.modulo_slug === slug);
    return mod ? mod.ativo : true;
  };

  const getModuloNome = (slug: string): string | null => {
    const mod = query.data?.find((m) => m.modulo_slug === slug);
    return mod?.nome_custom || null;
  };

  const getModuloPosicao = (slug: string): number => {
    const mod = query.data?.find((m) => m.modulo_slug === slug);
    if (mod) return mod.posicao;
    const def = DEFAULT_MODULES.find((d) => d.slug === slug);
    return def?.defaultPos ?? 99;
  };

  /** Returns slugs sorted by posicao, always including all DEFAULT_MODULES */
  const getSortedSlugs = (): string[] => {
    if (!query.data || query.data.length === 0) {
      return DEFAULT_MODULES.map((d) => d.slug);
    }
    const dbSlugs = [...query.data]
      .sort((a, b) => a.posicao - b.posicao)
      .map((m) => m.modulo_slug);
    // Append any DEFAULT_MODULES not yet in DB (new modules auto-appear at the end)
    const missingSlugs = DEFAULT_MODULES
      .filter((d) => !dbSlugs.includes(d.slug))
      .sort((a, b) => a.defaultPos - b.defaultPos)
      .map((d) => d.slug);
    return [...dbSlugs, ...missingSlugs];
  };

  return { ...query, isModuloAtivo, getModuloNome, getModuloPosicao, getSortedSlugs, modulos: query.data || [] };
}

export function useToggleModulo() {
  const qc = useQueryClient();
  const { empresaId } = useAuth();

  return useMutation({
    mutationFn: async ({ moduloSlug, ativo }: { moduloSlug: string; ativo: boolean }) => {
      if (!empresaId) throw new Error("Empresa não encontrada.");
      // Try update first
      const { data, error } = await supabase
        .from("empresa_modulos")
        .update({ ativo } as any)
        .eq("empresa_id", empresaId)
        .eq("modulo_slug", moduloSlug)
        .select();
      if (error) throw error;
      // If module row doesn't exist yet (new module), auto-insert it
      if (!data || data.length === 0) {
        const defMod = DEFAULT_MODULES.find((d) => d.slug === moduloSlug);
        const { error: insertErr } = await supabase
          .from("empresa_modulos")
          .insert({
            empresa_id: empresaId,
            modulo_slug: moduloSlug,
            ativo,
            posicao: defMod?.defaultPos ?? 99,
          });
        if (insertErr) throw insertErr;
      }
    },
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ["empresa_modulos", empresaId] });
      toast.success(`Módulo ${variables.ativo ? "ativado" : "desativado"} com sucesso`);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar módulo");
    },
  });
}

export function useUpdateModuloNome() {
  const qc = useQueryClient();
  const { empresaId } = useAuth();

  return useMutation({
    mutationFn: async ({ moduloSlug, nomeCustom }: { moduloSlug: string; nomeCustom: string | null }) => {
      if (!empresaId) throw new Error("Empresa não encontrada.");
      const { error } = await supabase
        .from("empresa_modulos")
        .update({ nome_custom: nomeCustom } as any)
        .eq("empresa_id", empresaId)
        .eq("modulo_slug", moduloSlug);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["empresa_modulos", empresaId] });
    },
    onError: () => {
      toast.error("Erro ao renomear módulo");
    },
  });
}

export function useUpdateModuloOrdem() {
  const qc = useQueryClient();
  const { empresaId } = useAuth();

  return useMutation({
    mutationFn: async (orderedSlugs: string[]) => {
      if (!empresaId) throw new Error("Empresa não encontrada.");
      // Update each module's position
      const promises = orderedSlugs.map((slug, index) =>
        supabase
          .from("empresa_modulos")
          .update({ posicao: index + 1 } as any)
          .eq("empresa_id", empresaId)
          .eq("modulo_slug", slug)
      );
      const results = await Promise.all(promises);
      const err = results.find((r) => r.error);
      if (err?.error) throw err.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["empresa_modulos", empresaId] });
      toast.success("Ordem dos módulos salva com sucesso");
    },
    onError: () => {
      toast.error("Erro ao salvar ordem dos módulos");
    },
  });
}
