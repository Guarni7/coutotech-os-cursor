import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  History, Clock, User, Plus, Pencil, Trash2, Loader2, Filter, Search,
  Receipt, ArrowRightLeft, CheckCircle2, XCircle, CreditCard, Shield, Settings,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuditLogs, getTabelaLabel, getAcaoLabel, getFieldLabel, type AuditLog } from "@/hooks/useAuditLog";

const TABELAS_FILTRO = [
  { value: "", label: "Todas as entidades" },
  { value: "clientes", label: "Clientes" },
  { value: "fornecedores", label: "Fornecedores" },
  { value: "produtos", label: "Produtos" },
  { value: "servicos", label: "Serviços" },
  { value: "ordens_servico", label: "Ordens de Serviço" },
  { value: "vendas", label: "Vendas" },
  { value: "agendamentos", label: "Agendamentos" },
  { value: "movimentacoes_financeiras", label: "Financeiro" },
  { value: "entradas_estoque", label: "Entradas de Estoque" },
  { value: "empresa", label: "Empresa" },
  { value: "profiles", label: "Usuários" },
];

const ACOES_FILTRO = [
  { value: "", label: "Todas as ações" },
  { value: "INSERT", label: "Criou" },
  { value: "UPDATE", label: "Editou" },
  { value: "DELETE", label: "Excluiu" },
  { value: "FATURAMENTO_OS", label: "Faturou OS" },
  { value: "FATURAMENTO_VENDA", label: "Faturou Venda" },
  { value: "ALTEROU_STATUS", label: "Alterou Status" },
  { value: "PAGAMENTO", label: "Confirmou Pagamento" },
  { value: "ALTEROU_TIPO_EMPRESA", label: "Alterou Tipo Empresa" },
  { value: "ALTEROU_PLANO", label: "Alterou Plano" },
];

const acaoIcon: Record<string, React.ReactNode> = {
  INSERT: <Plus className="h-3.5 w-3.5" />,
  UPDATE: <Pencil className="h-3.5 w-3.5" />,
  DELETE: <Trash2 className="h-3.5 w-3.5" />,
  FATURAMENTO_OS: <Receipt className="h-3.5 w-3.5" />,
  FATURAMENTO_VENDA: <Receipt className="h-3.5 w-3.5" />,
  ALTEROU_STATUS: <ArrowRightLeft className="h-3.5 w-3.5" />,
  APROVACAO: <CheckCircle2 className="h-3.5 w-3.5" />,
  CANCELAMENTO: <XCircle className="h-3.5 w-3.5" />,
  PAGAMENTO: <CreditCard className="h-3.5 w-3.5" />,
  ALTEROU_PERMISSAO: <Shield className="h-3.5 w-3.5" />,
  ALTEROU_TIPO_EMPRESA: <Settings className="h-3.5 w-3.5" />,
  ALTEROU_PLANO: <Settings className="h-3.5 w-3.5" />,
};

const acaoBadgeClass: Record<string, string> = {
  INSERT: "bg-success/10 text-success border-success/20",
  UPDATE: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  DELETE: "bg-destructive/10 text-destructive border-destructive/20",
  FATURAMENTO_OS: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  FATURAMENTO_VENDA: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  ALTEROU_STATUS: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  APROVACAO: "bg-success/10 text-success border-success/20",
  CANCELAMENTO: "bg-destructive/10 text-destructive border-destructive/20",
  PAGAMENTO: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  ALTEROU_PERMISSAO: "bg-violet-500/10 text-violet-600 border-violet-500/20",
  ALTEROU_TIPO_EMPRESA: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  ALTEROU_PLANO: "bg-blue-500/10 text-blue-600 border-blue-500/20",
};

function formatValue(val: any): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "Sim" : "Não";
  if (typeof val === "number") return val.toLocaleString("pt-BR");
  return String(val);
}

const PAGE_SIZE = 50;

const LogAtividades = () => {
  const [tabelaFiltro, setTabelaFiltro] = useState("");
  const [acaoFiltro, setAcaoFiltro] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [currentPage, setCurrentPage] = useState(0);

  const { data, isLoading } = useAuditLogs({
    tabela: tabelaFiltro || undefined,
    acao: acaoFiltro || undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
    page: currentPage,
    pageSize: PAGE_SIZE,
  });

  const logs = data?.logs || [];
  const totalCount = data?.total || 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const filteredLogs = logs.filter((log) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (log.usuario_nome || "").toLowerCase().includes(term) ||
      (log.usuario_email || "").toLowerCase().includes(term) ||
      getTabelaLabel(log.tabela).toLowerCase().includes(term)
    );
  });

  // Group logs by date
  const groupedLogs = filteredLogs.reduce<Record<string, AuditLog[]>>((acc, log) => {
    const dateKey = format(new Date(log.created_at), "yyyy-MM-dd");
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(log);
    return acc;
  }, {});

  const sortedDates = Object.keys(groupedLogs).sort((a, b) => b.localeCompare(a));

  const handleResetFilters = () => {
    setTabelaFiltro("");
    setAcaoFiltro("");
    setSearchTerm("");
    setDataInicio("");
    setDataFim("");
    setCurrentPage(0);
  };

  const hasFilters = tabelaFiltro || acaoFiltro || searchTerm || dataInicio || dataFim;

  return (
    <PageShell
      title="Log de Atividades"
      description="Histórico completo de alterações no sistema"
      icon={<History className="h-5 w-5" />}
    >
      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="py-4 px-5 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por usuário..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(0); }}
              />
            </div>
            <Select value={tabelaFiltro} onValueChange={(v) => { setTabelaFiltro(v === "all" ? "" : v); setCurrentPage(0); }}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Entidade" />
              </SelectTrigger>
              <SelectContent>
                {TABELAS_FILTRO.map((t) => (
                  <SelectItem key={t.value} value={t.value || "all"}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={acaoFiltro} onValueChange={(v) => { setAcaoFiltro(v === "all" ? "" : v); setCurrentPage(0); }}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Tipo de ação" />
              </SelectTrigger>
              <SelectContent>
                {ACOES_FILTRO.map((a) => (
                  <SelectItem key={a.value} value={a.value || "all"}>
                    {a.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">De</Label>
              <Input type="date" className="h-8 text-sm w-[160px]" value={dataInicio} onChange={(e) => { setDataInicio(e.target.value); setCurrentPage(0); }} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Até</Label>
              <Input type="date" className="h-8 text-sm w-[160px]" value={dataFim} onChange={(e) => { setDataFim(e.target.value); setCurrentPage(0); }} />
            </div>
            {hasFilters && (
              <Button size="sm" variant="ghost" className="text-xs text-destructive h-8" onClick={handleResetFilters}>
                Limpar filtros
              </Button>
            )}
            <div className="ml-auto text-xs text-muted-foreground">
              {totalCount} registro{totalCount !== 1 ? "s" : ""}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Logs */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : filteredLogs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <History className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">Nenhuma atividade registrada ainda.</p>
            <p className="text-xs mt-1">As alterações feitas no sistema aparecerão aqui.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {sortedDates.map((dateKey) => (
            <div key={dateKey}>
              <div className="flex items-center gap-3 mb-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {format(new Date(dateKey + "T12:00:00"), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <div className="space-y-2">
                {groupedLogs[dateKey].map((log) => (
                  <LogEntryCard key={log.id} log={log} />
                ))}
              </div>
            </div>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage === 0}
                onClick={() => setCurrentPage(p => p - 1)}
                className="gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                Página {currentPage + 1} de {totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage >= totalPages - 1}
                onClick={() => setCurrentPage(p => p + 1)}
                className="gap-1"
              >
                Próxima
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </PageShell>
  );
};

function LogEntryCard({ log }: { log: AuditLog }) {
  const [expanded, setExpanded] = useState(false);
  const hasDetails = log.campos_alterados && log.campos_alterados.length > 0;

  return (
    <Card
      className={`transition-all ${hasDetails ? "cursor-pointer hover:shadow-sm" : ""}`}
      onClick={() => hasDetails && setExpanded(!expanded)}
    >
      <CardContent className="py-3 px-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className={`text-[10px] gap-1 ${acaoBadgeClass[log.acao] || "bg-muted text-muted-foreground border-border"}`}>
              {acaoIcon[log.acao] || <Pencil className="h-3.5 w-3.5" />}
              {getAcaoLabel(log.acao)}
            </Badge>
            <Badge variant="secondary" className="text-[10px]">
              {getTabelaLabel(log.tabela)}
            </Badge>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <User className="h-3 w-3" />
              {log.usuario_nome || "Sistema"}
            </span>
          </div>
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-mono">
            <Clock className="h-3 w-3" />
            {format(new Date(log.created_at), "HH:mm:ss")}
          </span>
        </div>

        {expanded && hasDetails && (
          <div className="mt-3 pt-3 border-t border-border space-y-1.5">
            {log.campos_alterados!.map((campo) => (
              <div key={campo} className="text-xs flex items-start gap-2">
                <span className="font-medium text-foreground min-w-[110px]">{getFieldLabel(campo)}:</span>
                {log.dados_anteriores?.[campo] !== undefined && (
                  <>
                    <span className="text-muted-foreground line-through">
                      {formatValue(log.dados_anteriores?.[campo])}
                    </span>
                    <span className="text-muted-foreground">→</span>
                  </>
                )}
                <span className="text-foreground font-medium">
                  {formatValue(log.dados_novos?.[campo])}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default LogAtividades;
