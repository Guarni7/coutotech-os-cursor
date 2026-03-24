import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, User, Phone, Wrench, FileText, Calendar, AlertCircle } from "lucide-react";

interface Agendamento {
  id: string;
  cliente_nome: string;
  cliente_telefone?: string | null;
  servico_nome: string;
  data: string;
  horario: string;
  tecnico?: string | null;
  status: string;
  observacoes?: string | null;
  ordem_id?: string | null;
}

const DAYS_PT = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

function formatDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const dayName = DAYS_PT[date.getDay()];
  return `${dayName} — ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

function statusColor(s: string) {
  switch (s) {
    case "confirmado": return "bg-success/15 text-success";
    case "concluido": return "bg-primary/15 text-primary";
    case "cancelado": return "bg-destructive/15 text-destructive";
    default: return "bg-warning/15 text-warning";
  }
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  agendamento: Agendamento | null;
  onEdit: () => void;
  onDelete: () => void;
  onChangeStatus: (status: string) => void;
}

export function AgendamentoDetalhesDialog({ open, onOpenChange, agendamento, onEdit, onDelete, onChangeStatus }: Props) {
  if (!agendamento) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Detalhes do Agendamento
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{formatDate(agendamento.data)}</span>
            <Badge className={statusColor(agendamento.status)}>{agendamento.status}</Badge>
          </div>

          <div className="space-y-3 rounded-md border p-3">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-sm font-medium">{agendamento.cliente_nome}</p>
                {agendamento.cliente_telefone && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" />{agendamento.cliente_telefone}</p>
                )}
              </div>
            </div>

            {agendamento.servico_nome && (
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-muted-foreground shrink-0" />
                <p className="text-sm">{agendamento.servico_nome}</p>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
              <p className="text-sm">{agendamento.horario}</p>
            </div>

            {agendamento.tecnico && (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground shrink-0" />
                <p className="text-sm">Técnico: {agendamento.tecnico}</p>
              </div>
            )}

            {agendamento.ordem_id && (
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                <p className="text-sm text-primary">Vinculado a OS</p>
              </div>
            )}

            {agendamento.observacoes && (
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <p className="text-sm text-muted-foreground">{agendamento.observacoes}</p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {agendamento.status !== "confirmado" && (
              <Button size="sm" variant="outline" className="text-xs" onClick={() => onChangeStatus("confirmado")}>Confirmar</Button>
            )}
            {agendamento.status !== "pendente" && (
              <Button size="sm" variant="outline" className="text-xs" onClick={() => onChangeStatus("pendente")}>Pendente</Button>
            )}
            {agendamento.status !== "concluido" && (
              <Button size="sm" variant="outline" className="text-xs" onClick={() => onChangeStatus("concluido")}>Concluir</Button>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="destructive" size="sm" onClick={onDelete}>Excluir</Button>
          <Button variant="outline" size="sm" onClick={onEdit}>Editar</Button>
          <Button size="sm" onClick={() => onOpenChange(false)}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
