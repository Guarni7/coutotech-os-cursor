/**
 * Central configuration for business type adaptation.
 *
 * To add a new business type:
 * 1. Add the slug to TipoEmpresa in useEmpresa.ts
 * 2. Add a new entry in TIPO_EMPRESA_CONFIG below
 * 3. Add nomenclature presets in useNomenclatura.ts PRESETS_POR_TIPO
 * 4. Add the type to TIPOS_EMPRESA in useEmpresa.ts
 * That's it — sidebar, dashboard, pages, and nomenclatures auto-adapt.
 */

import type { TipoEmpresa } from "@/hooks/useEmpresa";

// ─── Module visibility per business type ────────────────────────────────────
// true = shown by default; user can still override via Configurações → Módulos
export interface TipoModulosConfig {
  clientes: boolean;
  fornecedores: boolean;
  produtos: boolean;
  servicos: boolean;
  entradas_estoque: boolean;
  ordens: boolean;
  vendas: boolean;
  agenda: boolean;
  financeiro: boolean;
  relatorios: boolean;
  log_atividades: boolean;
}

// ─── Dashboard widget keys ──────────────────────────────────────────────────
export type DashboardWidget =
  | "ordens_abertas"
  | "clientes_ativos"
  | "receita_mensal"
  | "produtos_estoque"
  | "vendas_pendentes"
  | "atendimentos_abertos"
  | "demandas_abertas"
  | "matriculas_ativas";

// ─── Module labels per type (sidebar + page titles) ─────────────────────────
export interface ModuleLabels {
  clientes: string;
  fornecedores: string;
  produtos: string;
  servicos: string;
  entradas_estoque: string;
  ordens: string;
  vendas: string;
  agenda: string;
  financeiro: string;
  relatorios: string;
  log_atividades: string;
}

// ─── Page config per module ─────────────────────────────────────────────────
export interface PageConfig {
  title: string;
  description: string;
  newButtonLabel: string;
  searchPlaceholder: string;
  /** Singular form for "Novo X" or "Excluir X?" */
  entitySingular: string;
  /** Plural form for totals like "Total de X" */
  entityPlural: string;
}

// ─── Per-type configuration ─────────────────────────────────────────────────
export interface TipoEmpresaConfigEntry {
  /** Subtitle shown in sidebar header */
  subtitulo: string;

  /** Primary flow route (main CTA on dashboard) */
  fluxoPrincipalRota: string;
  fluxoPrincipalLabel: string;

  /** Which dashboard stat cards to show (order matters) */
  dashboardWidgets: DashboardWidget[];

  /** Dashboard chart labels */
  chartLabel: string;
  chartDataKey: string;
  pieChartTitle: string;
  recentTableTitle: string;

  /** Column headers for the recent items table */
  recentTableColumns: { key: string; label: string }[];

  /** Default module visibility */
  modulosVisiveis: TipoModulosConfig;

  /** Module display names (sidebar + page titles) */
  moduleLabels: ModuleLabels;

  /** Per-page text config */
  pageConfig: Record<string, PageConfig>;
}

// ─── Helper: default page configs ───────────────────────────────────────────
function defaultPageConfigs(labels: ModuleLabels): Record<string, PageConfig> {
  return {
    clientes: {
      title: labels.clientes,
      description: `Gerencie seus ${labels.clientes.toLowerCase()} e histórico`,
      newButtonLabel: `Novo ${labels.clientes.replace(/s$/, '').replace(/es$/, '')}`,
      searchPlaceholder: `Buscar ${labels.clientes.toLowerCase()}...`,
      entitySingular: labels.clientes.replace(/s$/, '').replace(/es$/, ''),
      entityPlural: labels.clientes,
    },
    fornecedores: {
      title: labels.fornecedores,
      description: `Cadastro e gestão de ${labels.fornecedores.toLowerCase()}`,
      newButtonLabel: `Novo ${labels.fornecedores.replace(/es$/, '').replace(/s$/, '')}`,
      searchPlaceholder: `Buscar ${labels.fornecedores.toLowerCase()}...`,
      entitySingular: labels.fornecedores.replace(/es$/, '').replace(/s$/, ''),
      entityPlural: labels.fornecedores,
    },
    produtos: {
      title: labels.produtos,
      description: `Cadastro e controle de ${labels.produtos.toLowerCase()}`,
      newButtonLabel: `Novo ${labels.produtos.replace(/s$/, '')}`,
      searchPlaceholder: `Buscar ${labels.produtos.toLowerCase()}...`,
      entitySingular: labels.produtos.replace(/s$/, ''),
      entityPlural: labels.produtos,
    },
    servicos: {
      title: labels.servicos,
      description: `Cadastro de ${labels.servicos.toLowerCase()}`,
      newButtonLabel: `Novo ${labels.servicos.replace(/s$/, '').replace(/ço/, 'ço')}`,
      searchPlaceholder: `Buscar ${labels.servicos.toLowerCase()}...`,
      entitySingular: labels.servicos.replace(/s$/, ''),
      entityPlural: labels.servicos,
    },
    entradas_estoque: {
      title: labels.entradas_estoque,
      description: `Registro de ${labels.entradas_estoque.toLowerCase()}`,
      newButtonLabel: `Nova Entrada`,
      searchPlaceholder: `Buscar entradas...`,
      entitySingular: "Entrada",
      entityPlural: labels.entradas_estoque,
    },
    ordens: {
      title: labels.ordens,
      description: `Abertura, acompanhamento e gestão`,
      newButtonLabel: `Nova ${labels.ordens.replace(/s$/, '').replace(/ões/, 'ão').replace(/ens/, 'em')}`,
      searchPlaceholder: `Buscar ${labels.ordens.toLowerCase()}...`,
      entitySingular: labels.ordens.replace(/s$/, '').replace(/ões/, 'ão').replace(/ens/, 'em'),
      entityPlural: labels.ordens,
    },
    vendas: {
      title: labels.vendas,
      description: `Gestão de ${labels.vendas.toLowerCase()}`,
      newButtonLabel: `Nova ${labels.vendas.replace(/s$/, '')}`,
      searchPlaceholder: `Buscar ${labels.vendas.toLowerCase()}...`,
      entitySingular: labels.vendas.replace(/s$/, ''),
      entityPlural: labels.vendas,
    },
    agenda: {
      title: labels.agenda,
      description: `Visualize e gerencie seus agendamentos`,
      newButtonLabel: `Novo Agendamento`,
      searchPlaceholder: `Buscar agendamentos...`,
      entitySingular: "Agendamento",
      entityPlural: "Agendamentos",
    },
    financeiro: {
      title: labels.financeiro,
      description: `Controle financeiro e movimentações`,
      newButtonLabel: `Nova Movimentação`,
      searchPlaceholder: `Buscar movimentações...`,
      entitySingular: "Movimentação",
      entityPlural: "Movimentações",
    },
    relatorios: {
      title: labels.relatorios,
      description: `Análise de dados e indicadores`,
      newButtonLabel: "",
      searchPlaceholder: "",
      entitySingular: "Relatório",
      entityPlural: labels.relatorios,
    },
    log_atividades: {
      title: labels.log_atividades,
      description: `Histórico completo de alterações no sistema`,
      newButtonLabel: "",
      searchPlaceholder: "Buscar por usuário...",
      entitySingular: "Atividade",
      entityPlural: "Atividades",
    },
  };
}

// ─── Default labels ─────────────────────────────────────────────────────────
const LABELS_ASSISTENCIA: ModuleLabels = {
  clientes: "Clientes",
  fornecedores: "Fornecedores",
  produtos: "Produtos / Peças",
  servicos: "Serviços",
  entradas_estoque: "Entradas de Estoque",
  ordens: "Ordens de Serviço",
  vendas: "Vendas",
  agenda: "Agenda",
  financeiro: "Financeiro",
  relatorios: "Relatórios",
  log_atividades: "Log de Atividades",
};

const LABELS_COMERCIO: ModuleLabels = {
  clientes: "Clientes",
  fornecedores: "Fornecedores",
  produtos: "Produtos",
  servicos: "Serviços",
  entradas_estoque: "Entradas de Estoque",
  ordens: "Pedidos",
  vendas: "Vendas",
  agenda: "Agenda",
  financeiro: "Caixa / Financeiro",
  relatorios: "Relatórios",
  log_atividades: "Log de Atividades",
};

const LABELS_SERVICOS: ModuleLabels = {
  clientes: "Clientes",
  fornecedores: "Fornecedores",
  produtos: "Materiais",
  servicos: "Serviços",
  entradas_estoque: "Entradas de Estoque",
  ordens: "Atendimentos",
  vendas: "Contratos",
  agenda: "Agenda",
  financeiro: "Financeiro",
  relatorios: "Relatórios",
  log_atividades: "Log de Atividades",
};

const LABELS_EDUCACAO: ModuleLabels = {
  clientes: "Alunos",
  fornecedores: "Fornecedores",
  produtos: "Materiais Didáticos",
  servicos: "Cursos",
  entradas_estoque: "Entradas de Estoque",
  ordens: "Matrículas",
  vendas: "Vendas",
  agenda: "Agenda Escolar",
  financeiro: "Financeiro",
  relatorios: "Relatórios",
  log_atividades: "Log de Atividades",
};

const LABELS_CONTABILIDADE: ModuleLabels = {
  clientes: "Empresas / Clientes",
  fornecedores: "Fornecedores",
  produtos: "Documentos",
  servicos: "Serviços Contábeis",
  entradas_estoque: "Entradas de Estoque",
  ordens: "Obrigações / Demandas",
  vendas: "Contratos",
  agenda: "Agenda Fiscal",
  financeiro: "Financeiro",
  relatorios: "Relatórios",
  log_atividades: "Log de Atividades",
};

const LABELS_OUTRO: ModuleLabels = {
  clientes: "Clientes",
  fornecedores: "Fornecedores",
  produtos: "Produtos",
  servicos: "Serviços",
  entradas_estoque: "Entradas de Estoque",
  ordens: "Ordens",
  vendas: "Vendas",
  agenda: "Agenda",
  financeiro: "Financeiro",
  relatorios: "Relatórios",
  log_atividades: "Log de Atividades",
};

// ─── Configuration map ──────────────────────────────────────────────────────
export const TIPO_EMPRESA_CONFIG: Record<TipoEmpresa, TipoEmpresaConfigEntry> = {
  assistencia_tecnica: {
    subtitulo: "Gestão de Serviços",
    fluxoPrincipalRota: "/ordens",
    fluxoPrincipalLabel: "Nova Ordem de Serviço",
    dashboardWidgets: ["ordens_abertas", "clientes_ativos", "receita_mensal", "produtos_estoque"],
    chartLabel: "Ordens por Mês",
    chartDataKey: "ordens",
    pieChartTitle: "Status das Ordens",
    recentTableTitle: "Ordens de Serviço Recentes",
    recentTableColumns: [
      { key: "numero", label: "OS" },
      { key: "cliente_nome", label: "Cliente" },
      { key: "equipamento", label: "Equipamento" },
      { key: "status", label: "Status" },
      { key: "created_at", label: "Data" },
    ],
    modulosVisiveis: {
      clientes: true, fornecedores: true, produtos: true, servicos: true,
      entradas_estoque: true, ordens: true, vendas: true, agenda: true,
      financeiro: true, relatorios: true, log_atividades: true,
    },
    moduleLabels: LABELS_ASSISTENCIA,
    pageConfig: {
      ...defaultPageConfigs(LABELS_ASSISTENCIA),
      ordens: {
        title: "Ordens de Serviço",
        description: "Abertura, acompanhamento e gestão de ordens",
        newButtonLabel: "Nova Ordem",
        searchPlaceholder: "Buscar OS...",
        entitySingular: "Ordem de Serviço",
        entityPlural: "Ordens de Serviço",
      },
      clientes: {
        title: "Clientes",
        description: "Gerencie seus clientes e histórico de serviços",
        newButtonLabel: "Novo Cliente",
        searchPlaceholder: "Buscar por nome, CPF ou email...",
        entitySingular: "Cliente",
        entityPlural: "Clientes",
      },
    },
  },

  comercio_varejo: {
    subtitulo: "Gestão de Vendas",
    fluxoPrincipalRota: "/vendas",
    fluxoPrincipalLabel: "Nova Venda",
    dashboardWidgets: ["vendas_pendentes", "clientes_ativos", "receita_mensal", "produtos_estoque"],
    chartLabel: "Vendas por Mês",
    chartDataKey: "vendas_count",
    pieChartTitle: "Status das Vendas",
    recentTableTitle: "Vendas Recentes",
    recentTableColumns: [
      { key: "numero", label: "Nº" },
      { key: "cliente_nome", label: "Cliente" },
      { key: "total", label: "Total" },
      { key: "status", label: "Status" },
      { key: "created_at", label: "Data" },
    ],
    modulosVisiveis: {
      clientes: true, fornecedores: true, produtos: true, servicos: false,
      entradas_estoque: true, ordens: true, vendas: true, agenda: false,
      financeiro: true, relatorios: true, log_atividades: true,
    },
    moduleLabels: LABELS_COMERCIO,
    pageConfig: {
      ...defaultPageConfigs(LABELS_COMERCIO),
      ordens: {
        title: "Pedidos",
        description: "Gestão de pedidos e entregas",
        newButtonLabel: "Novo Pedido",
        searchPlaceholder: "Buscar pedidos...",
        entitySingular: "Pedido",
        entityPlural: "Pedidos",
      },
      financeiro: {
        title: "Caixa / Financeiro",
        description: "Controle de caixa e movimentações financeiras",
        newButtonLabel: "Nova Movimentação",
        searchPlaceholder: "Buscar movimentações...",
        entitySingular: "Movimentação",
        entityPlural: "Movimentações",
      },
    },
  },

  servicos: {
    subtitulo: "Gestão de Serviços",
    fluxoPrincipalRota: "/ordens",
    fluxoPrincipalLabel: "Novo Atendimento",
    dashboardWidgets: ["atendimentos_abertos", "clientes_ativos", "receita_mensal", "produtos_estoque"],
    chartLabel: "Atendimentos por Mês",
    chartDataKey: "ordens",
    pieChartTitle: "Status dos Atendimentos",
    recentTableTitle: "Atendimentos Recentes",
    recentTableColumns: [
      { key: "numero", label: "Nº" },
      { key: "cliente_nome", label: "Cliente" },
      { key: "equipamento", label: "Serviço" },
      { key: "status", label: "Status" },
      { key: "created_at", label: "Data" },
    ],
    modulosVisiveis: {
      clientes: true, fornecedores: false, produtos: false, servicos: true,
      entradas_estoque: false, ordens: true, vendas: false, agenda: true,
      financeiro: true, relatorios: true, log_atividades: true,
    },
    moduleLabels: LABELS_SERVICOS,
    pageConfig: {
      ...defaultPageConfigs(LABELS_SERVICOS),
      ordens: {
        title: "Atendimentos",
        description: "Gestão de atendimentos e prestação de serviços",
        newButtonLabel: "Novo Atendimento",
        searchPlaceholder: "Buscar atendimentos...",
        entitySingular: "Atendimento",
        entityPlural: "Atendimentos",
      },
      vendas: {
        title: "Contratos",
        description: "Gestão de contratos de serviço",
        newButtonLabel: "Novo Contrato",
        searchPlaceholder: "Buscar contratos...",
        entitySingular: "Contrato",
        entityPlural: "Contratos",
      },
      produtos: {
        title: "Materiais",
        description: "Cadastro de materiais utilizados",
        newButtonLabel: "Novo Material",
        searchPlaceholder: "Buscar materiais...",
        entitySingular: "Material",
        entityPlural: "Materiais",
      },
    },
  },

  educacao: {
    subtitulo: "Gestão Educacional",
    fluxoPrincipalRota: "/ordens",
    fluxoPrincipalLabel: "Nova Matrícula",
    dashboardWidgets: ["matriculas_ativas", "clientes_ativos", "receita_mensal", "produtos_estoque"],
    chartLabel: "Matrículas por Mês",
    chartDataKey: "ordens",
    pieChartTitle: "Status das Matrículas",
    recentTableTitle: "Matrículas Recentes",
    recentTableColumns: [
      { key: "numero", label: "Nº" },
      { key: "cliente_nome", label: "Aluno" },
      { key: "equipamento", label: "Curso / Turma" },
      { key: "status", label: "Status" },
      { key: "created_at", label: "Data" },
    ],
    modulosVisiveis: {
      clientes: true, fornecedores: false, produtos: false, servicos: true,
      entradas_estoque: false, ordens: true, vendas: false, agenda: true,
      financeiro: true, relatorios: true, log_atividades: true,
    },
    moduleLabels: LABELS_EDUCACAO,
    pageConfig: {
      ...defaultPageConfigs(LABELS_EDUCACAO),
      clientes: {
        title: "Alunos",
        description: "Cadastro e gestão de alunos",
        newButtonLabel: "Novo Aluno",
        searchPlaceholder: "Buscar alunos...",
        entitySingular: "Aluno",
        entityPlural: "Alunos",
      },
      ordens: {
        title: "Matrículas",
        description: "Gestão de matrículas e turmas",
        newButtonLabel: "Nova Matrícula",
        searchPlaceholder: "Buscar matrículas...",
        entitySingular: "Matrícula",
        entityPlural: "Matrículas",
      },
      servicos: {
        title: "Cursos",
        description: "Cadastro de cursos e turmas",
        newButtonLabel: "Novo Curso",
        searchPlaceholder: "Buscar cursos...",
        entitySingular: "Curso",
        entityPlural: "Cursos",
      },
      agenda: {
        title: "Agenda Escolar",
        description: "Calendário de aulas e eventos",
        newButtonLabel: "Novo Evento",
        searchPlaceholder: "Buscar eventos...",
        entitySingular: "Evento",
        entityPlural: "Eventos",
      },
    },
  },

  contabilidade: {
    subtitulo: "Gestão Contábil",
    fluxoPrincipalRota: "/ordens",
    fluxoPrincipalLabel: "Nova Demanda",
    dashboardWidgets: ["demandas_abertas", "clientes_ativos", "receita_mensal", "produtos_estoque"],
    chartLabel: "Demandas por Mês",
    chartDataKey: "ordens",
    pieChartTitle: "Status das Demandas",
    recentTableTitle: "Demandas Recentes",
    recentTableColumns: [
      { key: "numero", label: "Nº" },
      { key: "cliente_nome", label: "Empresa" },
      { key: "equipamento", label: "Serviço" },
      { key: "status", label: "Status" },
      { key: "created_at", label: "Data" },
    ],
    modulosVisiveis: {
      clientes: true, fornecedores: false, produtos: false, servicos: true,
      entradas_estoque: false, ordens: true, vendas: false, agenda: true,
      financeiro: true, relatorios: true, log_atividades: true,
    },
    moduleLabels: LABELS_CONTABILIDADE,
    pageConfig: {
      ...defaultPageConfigs(LABELS_CONTABILIDADE),
      clientes: {
        title: "Empresas / Clientes",
        description: "Gestão de empresas e clientes contábeis",
        newButtonLabel: "Nova Empresa",
        searchPlaceholder: "Buscar empresas...",
        entitySingular: "Empresa",
        entityPlural: "Empresas",
      },
      ordens: {
        title: "Obrigações / Demandas",
        description: "Controle de obrigações fiscais e demandas",
        newButtonLabel: "Nova Demanda",
        searchPlaceholder: "Buscar demandas...",
        entitySingular: "Demanda",
        entityPlural: "Demandas",
      },
      servicos: {
        title: "Serviços Contábeis",
        description: "Cadastro de serviços contábeis prestados",
        newButtonLabel: "Novo Serviço",
        searchPlaceholder: "Buscar serviços...",
        entitySingular: "Serviço",
        entityPlural: "Serviços",
      },
      produtos: {
        title: "Documentos",
        description: "Gestão de documentos contábeis",
        newButtonLabel: "Novo Documento",
        searchPlaceholder: "Buscar documentos...",
        entitySingular: "Documento",
        entityPlural: "Documentos",
      },
      agenda: {
        title: "Agenda Fiscal",
        description: "Calendário de obrigações e prazos fiscais",
        newButtonLabel: "Nova Obrigação",
        searchPlaceholder: "Buscar obrigações...",
        entitySingular: "Obrigação",
        entityPlural: "Obrigações",
      },
      vendas: {
        title: "Contratos",
        description: "Gestão de contratos de prestação de serviços",
        newButtonLabel: "Novo Contrato",
        searchPlaceholder: "Buscar contratos...",
        entitySingular: "Contrato",
        entityPlural: "Contratos",
      },
    },
  },

  outro: {
    subtitulo: "Gestão Empresarial",
    fluxoPrincipalRota: "/ordens",
    fluxoPrincipalLabel: "Nova Ordem",
    dashboardWidgets: ["ordens_abertas", "clientes_ativos", "receita_mensal", "produtos_estoque"],
    chartLabel: "Movimentações por Mês",
    chartDataKey: "ordens",
    pieChartTitle: "Status das Movimentações",
    recentTableTitle: "Movimentações Recentes",
    recentTableColumns: [
      { key: "numero", label: "Nº" },
      { key: "cliente_nome", label: "Cliente" },
      { key: "equipamento", label: "Descrição" },
      { key: "status", label: "Status" },
      { key: "created_at", label: "Data" },
    ],
    modulosVisiveis: {
      clientes: true, fornecedores: true, produtos: true, servicos: true,
      entradas_estoque: true, ordens: true, vendas: true, agenda: true,
      financeiro: true, relatorios: true, log_atividades: true,
    },
    moduleLabels: LABELS_OUTRO,
    pageConfig: defaultPageConfigs(LABELS_OUTRO),
  },
};

/**
 * Helper: get config for a given tipo.
 * Falls back to "outro" if unknown.
 */
export function getConfigForTipo(tipo: TipoEmpresa): TipoEmpresaConfigEntry {
  return TIPO_EMPRESA_CONFIG[tipo] || TIPO_EMPRESA_CONFIG.outro;
}

/**
 * Helper: get page config for a given tipo + module key.
 * Falls back to generic config.
 */
export function getPageConfig(tipo: TipoEmpresa, moduleKey: string): PageConfig {
  const config = getConfigForTipo(tipo);
  return config.pageConfig[moduleKey] || {
    title: moduleKey,
    description: "",
    newButtonLabel: "Novo",
    searchPlaceholder: "Buscar...",
    entitySingular: moduleKey,
    entityPlural: moduleKey,
  };
}

/**
 * Widget label map — maps widget keys to display labels per context.
 */
export const WIDGET_LABELS: Record<DashboardWidget, { title: string; icon: string }> = {
  ordens_abertas:       { title: "Ordens Abertas",       icon: "ClipboardList" },
  clientes_ativos:      { title: "Clientes Ativos",      icon: "Users" },
  receita_mensal:       { title: "Receita Mensal",       icon: "DollarSign" },
  produtos_estoque:     { title: "Produtos em Estoque",  icon: "Package" },
  vendas_pendentes:     { title: "Vendas Pendentes",     icon: "ShoppingCart" },
  atendimentos_abertos: { title: "Atendimentos Abertos", icon: "ClipboardList" },
  demandas_abertas:     { title: "Demandas Abertas",     icon: "ClipboardList" },
  matriculas_ativas:    { title: "Matrículas Ativas",    icon: "ClipboardList" },
};
