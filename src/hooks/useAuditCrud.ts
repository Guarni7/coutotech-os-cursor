/**
 * Wrapper that adds audit logging to Supabase CRUD mutations.
 * 
 * Usage in any page:
 *   const { logInsert, logUpdate, logDelete, logAction } = useAuditCrud();
 *   
 *   // After a successful insert:
 *   logInsert("clientes", newRecord.id, newRecord);
 *   
 *   // After a successful update:
 *   logUpdate("clientes", record.id, oldData, newData);
 *   
 *   // After a successful delete:
 *   logDelete("clientes", record.id, oldData);
 *   
 *   // For business actions (faturamento, status change, etc.):
 *   logAction("FATURAMENTO_OS", "ordens_servico", ordem.id, { status: "faturado" });
 */

import { useAuth } from "@/contexts/AuthContext";
import { registrarLog, computeChangedFields } from "@/hooks/useAuditLog";

export function useAuditCrud() {
  const { empresaId } = useAuth();

  const logInsert = (tabela: string, registroId: string, dadosNovos?: Record<string, any>) => {
    if (!empresaId) return;
    registrarLog({
      empresaId,
      tabela,
      registroId,
      acao: "INSERT",
      dadosNovos: dadosNovos || null,
    });
  };

  const logUpdate = (
    tabela: string,
    registroId: string,
    dadosAnteriores: Record<string, any>,
    dadosNovos: Record<string, any>
  ) => {
    if (!empresaId) return;
    const { campos, anterior, novo } = computeChangedFields(dadosAnteriores, dadosNovos);
    if (campos.length === 0) return; // nothing changed
    registrarLog({
      empresaId,
      tabela,
      registroId,
      acao: "UPDATE",
      dadosAnteriores: anterior,
      dadosNovos: novo,
      camposAlterados: campos,
    });
  };

  const logDelete = (tabela: string, registroId: string, dadosAnteriores?: Record<string, any>) => {
    if (!empresaId) return;
    registrarLog({
      empresaId,
      tabela,
      registroId,
      acao: "DELETE",
      dadosAnteriores: dadosAnteriores || null,
    });
  };

  /**
   * Log a business-specific action (e.g. FATURAMENTO_OS, ALTEROU_STATUS, etc.)
   */
  const logAction = (
    acao: string,
    tabela: string,
    registroId: string,
    dados?: Record<string, any>,
    dadosAnteriores?: Record<string, any>
  ) => {
    if (!empresaId) return;
    const camposAlterados = dados ? Object.keys(dados) : undefined;
    registrarLog({
      empresaId,
      tabela,
      registroId,
      acao,
      dadosNovos: dados || null,
      dadosAnteriores: dadosAnteriores || null,
      camposAlterados,
    });
  };

  return { logInsert, logUpdate, logDelete, logAction };
}
