import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Clock, User, Plus, Pencil, Trash2, Loader2, Receipt, ArrowRightLeft, CheckCircle2, XCircle, CreditCard, Shield, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuditLogsPorRegistro, getAcaoLabel, getFieldLabel, type AuditLog } from "@/hooks/useAuditLog";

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

function getIconForAcao(acao: string) {
  return acaoIcon[acao] || <Pencil className="h-3.5 w-3.5" />;
}

function getBadgeClassForAcao(acao: string) {
  return acaoBadgeClass[acao] || "bg-muted text-muted-foreground border-border";
}

function formatValue(val: any): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "Sim" : "Não";
  if (typeof val === "number") return val.toLocaleString("pt-BR");
  return String(val);
}

interface AuditHistoricoProps {
  tabela: string;
  registroId: string | null;
  maxHeight?: string;
}

export function AuditHistorico({ tabela, registroId, maxHeight = "400px" }: AuditHistoricoProps) {
  const { data: logs, isLoading } = useAuditLogsPorRegistro(tabela, registroId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!logs || logs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground text-sm">
        Nenhum histórico registrado ainda.
      </div>
    );
  }

  return (
    <ScrollArea style={{ maxHeight }} className="pr-3">
      <div className="relative pl-6">
        {/* Timeline line */}
        <div className="absolute left-[11px] top-2 bottom-2 w-px bg-border" />

        <div className="space-y-4">
          {logs.map((log) => (
            <AuditLogEntry key={log.id} log={log} />
          ))}
        </div>
      </div>
    </ScrollArea>
  );
}

function AuditLogEntry({ log }: { log: AuditLog }) {
  const isDelete = log.acao === "DELETE" || log.acao === "CANCELAMENTO";
  const isInsert = log.acao === "INSERT";
  const isUpdate = log.acao === "UPDATE";
  const hasChangedFields = log.campos_alterados && log.campos_alterados.length > 0;

  return (
    <div className="relative">
      {/* Timeline dot */}
      <div className={`absolute -left-6 top-1 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-background ${
        isInsert ? "bg-success/20" : isDelete ? "bg-destructive/20" : "bg-blue-500/20"
      }`}>
        <div className={`h-2 w-2 rounded-full ${
          isInsert ? "bg-success" : isDelete ? "bg-destructive" : "bg-blue-500"
        }`} />
      </div>

      <div className="rounded-lg border border-border bg-card p-3 space-y-2">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={`text-[10px] gap-1 ${getBadgeClassForAcao(log.acao)}`}>
              {getIconForAcao(log.acao)}
              {getAcaoLabel(log.acao)}
            </Badge>
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <User className="h-3 w-3" />
              {log.usuario_nome || "Sistema"}
            </span>
          </div>
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground font-mono">
            <Clock className="h-3 w-3" />
            {format(new Date(log.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}
          </span>
        </div>

        {/* Changed fields detail */}
        {(isUpdate || (!isInsert && !isDelete)) && hasChangedFields && (
          <div className="space-y-1.5 pt-1">
            {log.campos_alterados!.map((campo) => (
              <div key={campo} className="text-xs flex items-start gap-2">
                <span className="font-medium text-foreground min-w-[100px]">{getFieldLabel(campo)}:</span>
                <span className="text-muted-foreground line-through">
                  {formatValue(log.dados_anteriores?.[campo])}
                </span>
                <span className="text-foreground">→</span>
                <span className="text-foreground font-medium">
                  {formatValue(log.dados_novos?.[campo])}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Business action details (non-UPDATE actions with data) */}
        {!isUpdate && !isInsert && !isDelete && hasChangedFields && log.dados_novos && (
          <div className="space-y-1 pt-1">
            {Object.entries(log.dados_novos).map(([key, val]) => (
              <div key={key} className="text-xs flex items-start gap-2">
                <span className="font-medium text-foreground min-w-[100px]">{getFieldLabel(key)}:</span>
                <span className="text-foreground">{formatValue(val)}</span>
              </div>
            ))}
          </div>
        )}

        {isInsert && (
          <p className="text-xs text-muted-foreground">Registro criado</p>
        )}

        {isDelete && (
          <p className="text-xs text-muted-foreground">Registro excluído</p>
        )}
      </div>
    </div>
  );
}
