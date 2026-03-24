import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { useCallback } from "react";

export interface Nomenclatura {
  id: string;
  empresa_id: string;
  termo_original: string;
  termo_custom: string;
}

// Default terms that can be customized
export const TERMOS_PADRAO = [
  { original: "ordem_de_servico", label: "Ordem de Serviço" },
  { original: "tecnico", label: "Técnico" },
  { original: "equipamento", label: "Equipamento" },
  { original: "defeito", label: "Defeito" },
  { original: "diagnostico", label: "Diagnóstico" },
  { original: "cliente", label: "Cliente" },
  { original: "marca", label: "Marca" },
  { original: "modelo", label: "Modelo" },
  { original: "acessorios", label: "Acessórios" },
  { original: "garantia", label: "Garantia" },
];

// Preset nomenclaturas per business segment
export const PRESETS_POR_TIPO: Record<string, Record<string, string>> = {
  assistencia_tecnica: {}, // empty = use defaults
  comercio_varejo: {
    ordem_de_servico: "Pedido",
    tecnico: "Entregador",
    equipamento: "Produto",
    defeito: "Observações",
    diagnostico: "Notas",
    acessorios: "Itens adicionais",
    garantia: "Política de troca",
  },
  servicos: {
    ordem_de_servico: "Ordem de Serviço",
    tecnico: "Profissional",
    equipamento: "Serviço",
    defeito: "Solicitação",
    diagnostico: "Parecer",
    acessorios: "Documentos anexos",
    garantia: "Termos do serviço",
  },
  educacao: {
    ordem_de_servico: "Matrícula",
    tecnico: "Professor",
    equipamento: "Curso / Turma",
    defeito: "Observações",
    diagnostico: "Avaliação",
    cliente: "Aluno",
    acessorios: "Material didático",
    garantia: "Termos de uso",
  },
  contabilidade: {
    ordem_de_servico: "Demanda",
    tecnico: "Contador",
    equipamento: "Serviço",
    defeito: "Solicitação",
    diagnostico: "Parecer",
    cliente: "Cliente",
    acessorios: "Documentos",
    garantia: "Termos do contrato",
  },
  outro: {}, // user defines manually
};

// Backward compat aliases
export const PRESETS_DISTRIBUICAO = PRESETS_POR_TIPO.comercio_varejo;
export const PRESETS_ASSISTENCIA = PRESETS_POR_TIPO.assistencia_tecnica;

export function useNomenclaturas() {
  const { empresaId, loading } = useAuth();

  const query = useQuery({
    queryKey: ["empresa_nomenclaturas", empresaId],
    enabled: !loading && !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("empresa_nomenclaturas")
        .select("*")
        .eq("empresa_id", empresaId!);
      if (error) throw error;
      return (data || []) as Nomenclatura[];
    },
  });

  /** Translate a term. Returns custom name or the default label. */
  const t = useCallback(
    (termoOriginal: string): string => {
      const custom = query.data?.find((n) => n.termo_original === termoOriginal);
      if (custom) return custom.termo_custom;
      const padrao = TERMOS_PADRAO.find((p) => p.original === termoOriginal);
      return padrao?.label || termoOriginal;
    },
    [query.data]
  );

  return { ...query, t, nomenclaturas: query.data || [] };
}

export function useUpsertNomenclatura() {
  const qc = useQueryClient();
  const { empresaId } = useAuth();

  return useMutation({
    mutationFn: async ({ termoOriginal, termoCustom }: { termoOriginal: string; termoCustom: string }) => {
      if (!empresaId) throw new Error("Empresa não encontrada");

      if (!termoCustom.trim()) {
        const { error } = await supabase
          .from("empresa_nomenclaturas")
          .delete()
          .eq("empresa_id", empresaId)
          .eq("termo_original", termoOriginal);
        if (error) throw error;
        return;
      }

      const { error } = await supabase
        .from("empresa_nomenclaturas")
        .upsert(
          { empresa_id: empresaId, termo_original: termoOriginal, termo_custom: termoCustom.trim() } as any,
          { onConflict: "empresa_id,termo_original" }
        );
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["empresa_nomenclaturas"] });
    },
    onError: () => {
      toast.error("Erro ao atualizar nomenclatura");
    },
  });
}

/** Bulk apply nomenclaturas in a single operation - safe for tipo_empresa changes */
export function useBulkUpsertNomenclaturas() {
  const qc = useQueryClient();
  const { empresaId } = useAuth();

  return useMutation({
    mutationFn: async (items: { termoOriginal: string; termoCustom: string }[]) => {
      if (!empresaId) throw new Error("Empresa não encontrada");

      // Separate deletes (empty custom = revert) from upserts
      const toDelete = items.filter((i) => !i.termoCustom.trim());
      const toUpsert = items.filter((i) => i.termoCustom.trim());

      // Delete reverted terms
      if (toDelete.length > 0) {
        const { error } = await supabase
          .from("empresa_nomenclaturas")
          .delete()
          .eq("empresa_id", empresaId)
          .in("termo_original", toDelete.map((d) => d.termoOriginal));
        if (error) throw error;
      }

      // Upsert custom terms
      if (toUpsert.length > 0) {
        const { error } = await supabase
          .from("empresa_nomenclaturas")
          .upsert(
            toUpsert.map((i) => ({
              empresa_id: empresaId,
              termo_original: i.termoOriginal,
              termo_custom: i.termoCustom.trim(),
            })) as any[],
            { onConflict: "empresa_id,termo_original" }
          );
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["empresa_nomenclaturas"] });
    },
    onError: (err) => {
      console.error("Erro ao atualizar nomenclaturas em lote:", err);
      toast.error("Erro ao atualizar nomenclaturas");
    },
  });
}
