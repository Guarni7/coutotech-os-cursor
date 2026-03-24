import { useState, useMemo } from "react";
import { CalendarDays, Plus, ChevronLeft, ChevronRight, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AgendamentoFormDialog } from "@/components/agenda/AgendamentoFormDialog";
import { AgendamentoDetalhesDialog } from "@/components/agenda/AgendamentoDetalhesDialog";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DAYS_FULL = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateString(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function statusColor(s: string) {
  switch (s) {
    case "confirmado": return "bg-success/15 text-success";
    case "concluido": return "bg-primary/15 text-primary";
    case "cancelado": return "bg-destructive/15 text-destructive";
    default: return "bg-warning/15 text-warning";
  }
}

const Agenda = () => {
  const { empresaId } = useAuth();
  const qc = useQueryClient();
  const { page } = useTipoEmpresaConfig();
  const pc = page("agenda");
  const now = new Date();
  const todayStr = formatLocalDate(now);

  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const [formOpen, setFormOpen] = useState(false);
  const [editingAgendamento, setEditingAgendamento] = useState<any>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailAgendamento, setDetailAgendamento] = useState<any>(null);

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfMonth(viewYear, viewMonth);

  const selectedParsed = parseDateString(selectedDate);
  const selectedDayName = DAYS_FULL[selectedParsed.getDay()];
  const selectedDay = selectedParsed.getDate();
  const selectedMonth = selectedParsed.getMonth();
  const selectedYear = selectedParsed.getFullYear();

  // Fetch agendamentos for the viewed month
  const startDate = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-01`;
  const endDate = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(daysInMonth).padStart(2, "0")}`;

  const { data: agendamentos = [] } = useQuery({
    queryKey: ["agendamentos", empresaId, startDate, endDate],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agendamentos")
        .select("*")
        .eq("empresa_id", empresaId!)
        .gte("data", startDate)
        .lte("data", endDate)
        .order("horario", { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const agendamentosByDay = useMemo(() => {
    const map: Record<number, any[]> = {};
    agendamentos.forEach(a => {
      const d = parseDateString(a.data).getDate();
      if (!map[d]) map[d] = [];
      map[d].push(a);
    });
    return map;
  }, [agendamentos]);

  const selectedDayAgendamentos = agendamentos.filter(a => a.data === selectedDate);

  const prev = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const next = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };
  const goToday = () => {
    setViewMonth(now.getMonth());
    setViewYear(now.getFullYear());
    setSelectedDate(todayStr);
  };

  const handleDayClick = (day: number) => {
    const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    setSelectedDate(dateStr);
  };

  const handleEventClick = (ag: any) => {
    setDetailAgendamento(ag);
    setDetailOpen(true);
  };

  const handleChangeStatus = async (status: string) => {
    if (!detailAgendamento) return;
    const { error } = await supabase.from("agendamentos").update({ status }).eq("id", detailAgendamento.id);
    if (error) { toast.error("Erro ao atualizar status"); return; }
    toast.success(`Status alterado para ${status}`);
    qc.invalidateQueries({ queryKey: ["agendamentos"] });
    setDetailAgendamento({ ...detailAgendamento, status });
  };

  const handleDelete = async () => {
    if (!detailAgendamento) return;
    const { error } = await supabase.from("agendamentos").delete().eq("id", detailAgendamento.id);
    if (error) { toast.error("Erro ao excluir"); return; }
    toast.success("Agendamento excluído");
    setDetailOpen(false);
    qc.invalidateQueries({ queryKey: ["agendamentos"] });
  };

  const handleEdit = () => {
    setDetailOpen(false);
    setEditingAgendamento(detailAgendamento);
    setFormOpen(true);
  };

  const handleNewAgendamento = () => {
    setEditingAgendamento(null);
    setFormOpen(true);
  };

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const todayDay = now.getDate();
  const todayMonth = now.getMonth();
  const todayYear = now.getFullYear();

  const upcomingAgendamentos = agendamentos.filter(a => a.data > todayStr).slice(0, 4);
  const confirmados = agendamentos.filter(a => a.status === "confirmado").length;
  const pendentes = agendamentos.filter(a => a.status === "pendente").length;
  const diasComAg = new Set(agendamentos.map(a => a.data)).size;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{pc.title}</h1>
            <p className="text-sm text-muted-foreground">{pc.description}</p>
          </div>
        </div>
        <Button size="sm" className="gap-1.5" onClick={handleNewAgendamento}>
          <Plus className="h-3.5 w-3.5" />{pc.newButtonLabel}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Calendar */}
        <Card className="glass-card lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-medium">
                {MONTHS[viewMonth]} de {viewYear}
              </CardTitle>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={goToday}>Hoje</Button>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={prev}><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={next}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-px">
              {DAYS.map(d => (
                <div key={d} className="text-center text-[11px] font-medium text-muted-foreground py-2 uppercase tracking-wider">{d}</div>
              ))}
              {cells.map((day, i) => {
                const hasEvents = day ? !!agendamentosByDay[day] : false;
                const isToday = day === todayDay && viewMonth === todayMonth && viewYear === todayYear;
                const dayDateStr = day ? `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
                const isSelected = dayDateStr === selectedDate;
                return (
                  <div
                    key={i}
                    onClick={() => day && handleDayClick(day)}
                    className={`min-h-[60px] p-1.5 border border-border/30 rounded-sm text-sm transition-colors
                      ${day ? 'hover:bg-muted/30 cursor-pointer' : ''}
                      ${isToday ? 'bg-primary/10 border-primary/30' : ''}
                      ${isSelected && !isToday ? 'bg-accent border-accent-foreground/30 ring-1 ring-primary/40' : ''}
                      ${isSelected && isToday ? 'ring-2 ring-primary' : ''}
                    `}
                  >
                    {day && (
                      <>
                        <span className={`text-xs font-mono ${isToday ? 'text-primary font-bold' : isSelected ? 'text-accent-foreground font-semibold' : 'text-muted-foreground'}`}>{day}</span>
                        {hasEvents && (
                          <div className="mt-1 space-y-0.5">
                            {agendamentosByDay[day].slice(0, 2).map((a, j) => (
                              <div
                                key={j}
                                onClick={(e) => { e.stopPropagation(); handleEventClick(a); }}
                                className={`text-[9px] px-1 py-0.5 rounded truncate cursor-pointer hover:opacity-80 ${statusColor(a.status)}`}
                              >
                                {a.horario?.slice(0, 5)} {a.cliente_nome?.split(" ")[0]}
                              </div>
                            ))}
                            {agendamentosByDay[day].length > 2 && (
                              <p className="text-[9px] text-muted-foreground text-center">+{agendamentosByDay[day].length - 2}</p>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">
                {selectedDayName} — {String(selectedDay).padStart(2, "0")}/{String(selectedMonth + 1).padStart(2, "0")}/{selectedYear}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedDayAgendamentos.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">Nenhum agendamento para esta data.</p>
              ) : (
                selectedDayAgendamentos.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => handleEventClick(a)}
                    className="flex items-start gap-3 p-2.5 rounded-md bg-muted/30 border border-border/30 cursor-pointer hover:bg-muted/50 transition-colors"
                  >
                    <div className="text-center min-w-[40px]">
                      <p className="text-xs font-mono font-bold text-primary">{a.horario?.slice(0, 5)}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{a.cliente_nome}</p>
                      <p className="text-xs text-muted-foreground">{a.servico_nome}</p>
                    </div>
                    <Badge variant="secondary" className={`text-[9px] shrink-0 ${statusColor(a.status)}`}>
                      {a.status}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Próximos Agendamentos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {upcomingAgendamentos.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-2">Sem agendamentos futuros</p>
              ) : (
                upcomingAgendamentos.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-2 text-xs cursor-pointer hover:bg-muted/30 rounded p-1 transition-colors"
                    onClick={() => handleEventClick(a)}
                  >
                    <span className="font-mono text-muted-foreground w-12">
                      {parseDateString(a.data).getDate()}/{String(viewMonth + 1).padStart(2, "0")}
                    </span>
                    <span className="font-mono text-primary w-10">{a.horario?.slice(0, 5)}</span>
                    <span className="truncate flex-1">{a.cliente_nome}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Resumo do Mês</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center p-2 rounded-md bg-muted/30">
                  <p className="text-lg font-bold font-mono text-primary">{agendamentos.length}</p>
                  <p className="text-[10px] text-muted-foreground">Agendamentos</p>
                </div>
                <div className="text-center p-2 rounded-md bg-muted/30">
                  <p className="text-lg font-bold font-mono text-success">{confirmados}</p>
                  <p className="text-[10px] text-muted-foreground">Confirmados</p>
                </div>
                <div className="text-center p-2 rounded-md bg-muted/30">
                  <p className="text-lg font-bold font-mono text-warning">{pendentes}</p>
                  <p className="text-[10px] text-muted-foreground">Pendentes</p>
                </div>
                <div className="text-center p-2 rounded-md bg-muted/30">
                  <p className="text-lg font-bold font-mono text-info">{diasComAg}</p>
                  <p className="text-[10px] text-muted-foreground">Dias com agenda</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dialogs */}
      <AgendamentoFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        agendamento={editingAgendamento}
        defaultDate={selectedDate}
        onSaved={() => qc.invalidateQueries({ queryKey: ["agendamentos"] })}
      />

      <AgendamentoDetalhesDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        agendamento={detailAgendamento}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onChangeStatus={handleChangeStatus}
      />
    </div>
  );
};

export default Agenda;
