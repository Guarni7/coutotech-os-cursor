import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface AuditLog {
  id: string;
  empresa_id: string;
  tabela: string;
  registro_id: string;
  acao: string;
  usuario_id: string | null;
  usuario_nome: string | null;
  usuario_email: string | null;
  dados_anteriores: Record<string, any> | null;
  dados_novos: Record<string, any> | null;
  campos_alterados: string[] | null;
  created_at: string;
}

// ─── Friendly table labels ──────────────────────────────────────────────────
const TABELA_LABELS: Record<string, string> = {
  clientes: "Clientes",
  fornecedores: "Fornecedores",
  produtos: "Produtos",
  servicos: "Serviços",
  ordens_servico: "Ordens de Serviço",
  vendas: "Vendas",
  venda_itens: "Itens de Venda",
  os_produtos: "Produtos da OS",
  os_servicos: "Serviços da OS",
  agendamentos: "Agendamentos",
  movimentacoes_financeiras: "Financeiro",
  entradas_estoque: "Entradas de Estoque",
  empresa: "Empresa",
  profiles: "Usuários",
  planos: "Planos",
  licencas: "Licenças",
  user_roles: "Permissões",
  empresa_modulos: "Módulos",
};

// ─── Friendly action labels (business-aware) ────────────────────────────────
const ACAO_LABELS: Record<string, string> = {
  INSERT: "Criou",
  UPDATE: "Editou",
  DELETE: "Excluiu",
  FATURAMENTO_OS: "Faturou OS",
  FATURAMENTO_VENDA: "Faturou Venda",
  ALTEROU_STATUS: "Alterou Status",
  APROVACAO: "Aprovado",
  CANCELAMENTO: "Cancelado",
  PAGAMENTO: "Confirmou Pagamento",
  GEROU_LICENCA: "Gerou Licença",
  ALTEROU_PLANO: "Alterou Plano",
  ALTEROU_TIPO_EMPRESA: "Alterou Tipo de Empresa",
  ALTEROU_PERMISSAO: "Alterou Permissão",
};

// ─── Friendly field labels ──────────────────────────────────────────────────
const FIELD_LABELS: Record<string, string> = {
  // Common
  nome: "Nome",
  email: "E-mail",
  telefone: "Telefone",
  endereco: "Endereço",
  cpf_cnpj: "CPF/CNPJ",
  status: "Status",
  observacoes: "Observações",
  created_at: "Data de Criação",
  updated_at: "Data de Atualização",
  empresa_id: "Empresa",

  // Clientes
  contato: "Contato",

  // Fornecedores
  cidade: "Cidade",
  categoria: "Categoria",

  // Produtos
  codigo: "Código",
  preco_venda: "Preço de Venda",
  preco_custo: "Preço de Custo",
  estoque: "Estoque",
  estoque_minimo: "Estoque Mínimo",

  // Serviços
  descricao: "Descrição",
  preco: "Preço",
  duracao: "Duração",

  // OS
  equipamento: "Equipamento",
  defeito: "Defeito",
  diagnostico: "Diagnóstico",
  tecnico: "Técnico",
  valor: "Valor",
  marca: "Marca",
  modelo: "Modelo",
  numero: "Número",
  numero_serie: "Número de Série",
  acessorios: "Acessórios",
  senha_equipamento: "Senha do Equipamento",
  data_entrada: "Data de Entrada",
  data_conclusao: "Data de Conclusão",
  previsao: "Previsão",
  faturado: "Faturado",
  forma_pagamento: "Forma de Pagamento",
  desconto_tipo: "Tipo de Desconto",
  desconto_valor: "Valor do Desconto",
  termo_garantia: "Termo de Garantia",
  orcamento_status: "Status do Orçamento",
  orcamento_respondido_em: "Orçamento Respondido em",
  data_pagamento: "Data de Pagamento",
  cliente_nome: "Cliente",
  cliente_telefone: "Telefone do Cliente",
  cliente_id: "Cliente",

  // Vendas
  total: "Total",
  pagamento: "Pagamento",
  status_entrega: "Status de Entrega",

  // Financeiro
  tipo: "Tipo",
  data: "Data",
  data_vencimento: "Data de Vencimento",
  referencia_tipo: "Tipo de Referência",
  referencia_id: "Referência",
  origem: "Origem",
  fornecedor_id: "Fornecedor",

  // Agenda
  horario: "Horário",
  servico_nome: "Serviço",
  servico_id: "Serviço",
  ordem_id: "Ordem de Serviço",

  // Entradas de Estoque
  quantidade: "Quantidade",
  valor_compra: "Valor de Compra",
  numero_nota: "Nº Nota Fiscal",
  data_compra: "Data de Compra",
  produto_id: "Produto",

  // Empresa
  nome_fantasia: "Nome Fantasia",
  cnpj: "CNPJ",
  inscricao_estadual: "Inscrição Estadual",
  cep: "CEP",
  bairro: "Bairro",
  estado: "Estado",
  celular: "Celular",
  site: "Site",
  redes_sociais: "Redes Sociais",
  logo_url: "Logo",
  chave_pix: "Chave PIX",
  qrcode_pix_url: "QR Code PIX",
  rodape_documento: "Rodapé do Documento",
  tipo_empresa: "Tipo de Empresa",
  plano_id: "Plano",
  assinatura_status: "Status da Assinatura",
  assinatura_inicio: "Início da Assinatura",
  assinatura_vencimento: "Vencimento da Assinatura",
  trial_dias: "Dias de Teste",
  notif_ativo: "Notificações Ativas",
  notif_canal: "Canal de Notificação",
  notif_status_gatilhos: "Gatilhos de Notificação",

  // Licenças
  chave: "Chave",
  validade: "Validade",
  tipo_licenca: "Tipo de Licença",
  max_usuarios: "Máx. Usuários",
  ativada: "Ativada",
  revogada: "Revogada",
  machine_id: "ID da Máquina",
  hostname: "Hostname",
  manutencao_valida_ate: "Manutenção Válida Até",
  cliente_email: "E-mail do Cliente",

  // Roles
  role: "Perfil de Acesso",
  user_id: "Usuário",

  // Módulos
  modulo_slug: "Módulo",
  ativo: "Ativo",
  posicao: "Posição",
  nome_custom: "Nome Personalizado",
};

export function getTabelaLabel(tabela: string): string {
  return TABELA_LABELS[tabela] || tabela;
}

export function getAcaoLabel(acao: string): string {
  return ACAO_LABELS[acao] || acao;
}

export function getFieldLabel(field: string): string {
  return FIELD_LABELS[field] || field.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Fetch audit logs for a specific record.
 */
export function useAuditLogsPorRegistro(tabela: string, registroId: string | null) {
  return useQuery({
    queryKey: ["audit_logs", tabela, registroId],
    enabled: !!registroId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_logs" as any)
        .select("*")
        .eq("tabela", tabela)
        .eq("registro_id", registroId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data || []) as unknown as AuditLog[];
    },
  });
}

/**
 * Fetch paginated audit logs for the empresa (centralized view).
 */
export function useAuditLogs(filters?: {
  tabela?: string;
  usuarioId?: string;
  acao?: string;
  dataInicio?: string;
  dataFim?: string;
  page?: number;
  pageSize?: number;
}) {
  const { empresaId } = useAuth();
  const currentPage = filters?.page || 0;
  const pageSize = filters?.pageSize || 50;

  return useQuery({
    queryKey: ["audit_logs_all", empresaId, filters],
    enabled: !!empresaId,
    queryFn: async () => {
      let query = supabase
        .from("audit_logs" as any)
        .select("*", { count: "exact" })
        .eq("empresa_id", empresaId!)
        .order("created_at", { ascending: false })
        .range(currentPage * pageSize, (currentPage + 1) * pageSize - 1);

      if (filters?.tabela) {
        query = query.eq("tabela", filters.tabela);
      }
      if (filters?.usuarioId) {
        query = query.eq("usuario_id", filters.usuarioId);
      }
      if (filters?.acao) {
        query = query.eq("acao", filters.acao);
      }
      if (filters?.dataInicio) {
        query = query.gte("created_at", filters.dataInicio);
      }
      if (filters?.dataFim) {
        query = query.lte("created_at", filters.dataFim + "T23:59:59");
      }

      const { data, error, count } = await query;
      if (error) throw error;
      return {
        logs: (data || []) as unknown as AuditLog[],
        total: count || 0,
      };
    },
  });
}

/**
 * Record an audit log entry from the frontend.
 */
export async function registrarLog(params: {
  empresaId: string;
  tabela: string;
  registroId: string;
  acao: string;
  dadosAnteriores?: Record<string, any> | null;
  dadosNovos?: Record<string, any> | null;
  camposAlterados?: string[];
}) {
  const { error } = await supabase.rpc("registrar_audit_log" as any, {
    _empresa_id: params.empresaId,
    _tabela: params.tabela,
    _registro_id: params.registroId,
    _acao: params.acao,
    _dados_anteriores: params.dadosAnteriores || null,
    _dados_novos: params.dadosNovos || null,
    _campos_alterados: params.camposAlterados || null,
  });
  if (error) console.error("[AuditLog] Erro ao registrar:", error);
}

/**
 * Helper to compute changed fields between old and new data.
 */
export function computeChangedFields(
  oldData: Record<string, any>,
  newData: Record<string, any>
): { campos: string[]; anterior: Record<string, any>; novo: Record<string, any> } {
  const campos: string[] = [];
  const anterior: Record<string, any> = {};
  const novo: Record<string, any> = {};

  const ignoredKeys = ["updated_at", "created_at"];

  for (const key of Object.keys(newData)) {
    if (ignoredKeys.includes(key)) continue;
    if (JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])) {
      campos.push(key);
      anterior[key] = oldData[key];
      novo[key] = newData[key];
    }
  }

  return { campos, anterior, novo };
}
