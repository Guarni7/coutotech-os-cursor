import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Loader2, Wrench, DollarSign, Monitor } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

const statusLabels: Record<string, { label: string; cls: string }> = {
  recebido: { label: "Recebido", cls: "bg-primary/15 text-primary" },
  analise: { label: "Em Análise", cls: "bg-blue-100 text-blue-700" },
  aguardando_aprovacao: { label: "Aguard. Aprovação", cls: "bg-amber-100 text-amber-700" },
  manutencao: { label: "Em Manutenção", cls: "bg-cyan-100 text-cyan-700" },
  finalizado: { label: "Finalizado", cls: "bg-emerald-100 text-emerald-700" },
  aberta: { label: "Aberta", cls: "bg-primary/15 text-primary" },
  andamento: { label: "Em Andamento", cls: "bg-cyan-100 text-cyan-700" },
  finalizada: { label: "Finalizada", cls: "bg-emerald-100 text-emerald-700" },
  entregue: { label: "Entregue", cls: "bg-muted text-muted-foreground" },
};

interface Props {
  cliente: Tables<"clientes"> | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function ClienteHistoricoDialog({ cliente, open, onOpenChange }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ["cliente_historico", cliente?.id],
    enabled: open && !!cliente?.id,
    queryFn: async () => {
      const { data: ordens, error } = await supabase
        .from("ordens_servico")
        .select("*")
        .eq("cliente_id", cliente!.id)
        .order("data_entrada", { ascending: false });
      if (error) throw error;
      return ordens;
    },
  });

  const ordens = data || [];
  const totalGasto = ordens.reduce((sum, os) => sum + (os.valor || 0), 0);
  const equipamentos = [...new Set(ordens.map(os => `${os.equipamento}${os.marca ? ` ${os.marca}` : ""}${os.modelo ? ` ${os.modelo}` : ""}`))];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Histórico — {cliente?.nome}</DialogTitle>
          <DialogDescription>Ordens de serviço, equipamentos e total gasto</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="space-y-5">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-border/50 p-3 text-center">
                <Wrench className="h-4 w-4 mx-auto text-primary mb-1" />
                <p className="text-xl font-bold font-mono text-primary">{ordens.length}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Ordens</p>
              </div>
              <div className="rounded-lg border border-border/50 p-3 text-center">
                <DollarSign className="h-4 w-4 mx-auto text-emerald-600 mb-1" />
                <p className="text-xl font-bold font-mono text-emerald-600">R$ {totalGasto.toFixed(2)}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Total Gasto</p>
              </div>
              <div className="rounded-lg border border-border/50 p-3 text-center">
                <Monitor className="h-4 w-4 mx-auto text-blue-600 mb-1" />
                <p className="text-xl font-bold font-mono text-blue-600">{equipamentos.length}</p>
                <p className="text-[10px] text-muted-foreground uppercase">Equipamentos</p>
              </div>
            </div>

            {/* Equipamentos */}
            {equipamentos.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Equipamentos</h3>
                <div className="flex flex-wrap gap-1.5">
                  {equipamentos.map((eq, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">{eq}</Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Ordens */}
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Ordens de Serviço</h3>
              {ordens.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma ordem de serviço encontrada.</p>
              ) : (
                <div className="rounded-md border border-border/50 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">OS</th>
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Equipamento</th>
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Status</th>
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Data</th>
                        <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ordens.map(os => {
                        const st = statusLabels[os.status];
                        return (
                          <tr key={os.id} className="border-t border-border/30 hover:bg-muted/30">
                            <td className="py-2 px-3 font-mono text-xs font-medium text-primary">{os.numero}</td>
                            <td className="py-2 px-3 text-xs">{os.equipamento}</td>
                            <td className="py-2 px-3">
                              {st && <Badge variant="secondary" className={`text-[10px] ${st.cls}`}>{st.label}</Badge>}
                            </td>
                            <td className="py-2 px-3 text-xs text-muted-foreground">{new Date(os.data_entrada).toLocaleDateString("pt-BR")}</td>
                            <td className="py-2 px-3 text-right font-mono text-xs">R$ {(os.valor || 0).toFixed(2)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
