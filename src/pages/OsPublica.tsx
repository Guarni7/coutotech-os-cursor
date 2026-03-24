import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Building2, Phone, Wrench, Clock, CheckCircle2, XCircle, Shield, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const statusLabels: Record<string, { label: string; cls: string }> = {
  recebido: { label: "Recebido", cls: "bg-primary/15 text-primary" },
  analise: { label: "Em Análise", cls: "bg-blue-100 text-blue-700" },
  aguardando_aprovacao: { label: "Aguardando Aprovação", cls: "bg-amber-100 text-amber-700" },
  manutencao: { label: "Em Manutenção", cls: "bg-cyan-100 text-cyan-700" },
  finalizado: { label: "Finalizado", cls: "bg-emerald-100 text-emerald-700" },
  aberta: { label: "Aberta", cls: "bg-primary/15 text-primary" },
  andamento: { label: "Em Andamento", cls: "bg-cyan-100 text-cyan-700" },
  aguardando: { label: "Aguardando Peça", cls: "bg-amber-100 text-amber-700" },
  finalizada: { label: "Finalizada", cls: "bg-emerald-100 text-emerald-700" },
  entregue: { label: "Entregue", cls: "bg-muted text-muted-foreground" },
};

const statusSteps = ["recebido", "analise", "aguardando_aprovacao", "manutencao", "finalizado"];
const statusStepLabels = ["Recebido", "Em Análise", "Aguard. Aprovação", "Em Manutenção", "Finalizado"];

const orcamentoLabels: Record<string, { label: string; cls: string }> = {
  pendente: { label: "Pendente", cls: "bg-amber-100 text-amber-700" },
  aprovado: { label: "Aprovado", cls: "bg-emerald-100 text-emerald-700" },
  reprovado: { label: "Reprovado", cls: "bg-red-100 text-red-700" },
};

export default function OsPublica() {
  const { numero } = useParams<{ numero: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState<"aprovar" | "reprovar" | null>(null);

  const { data: os, isLoading, error } = useQuery({
    queryKey: ["os_publica", numero],
    enabled: !!numero,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_os_publica", { p_numero: numero! });
      if (error) throw error;
      return data as any;
    },
  });

  const responder = useMutation({
    mutationFn: async (aprovado: boolean) => {
      const { data, error } = await supabase.rpc("responder_orcamento", {
        p_numero: numero!,
        p_aprovado: aprovado,
      });
      if (error) throw error;
      if (!data) throw new Error("Orçamento já foi respondido ou OS não encontrada.");
      return data;
    },
    onSuccess: (_, aprovado) => {
      toast({ title: aprovado ? "Orçamento aprovado!" : "Orçamento reprovado", description: aprovado ? "O serviço será iniciado em breve." : "A assistência foi notificada." });
      queryClient.invalidateQueries({ queryKey: ["os_publica", numero] });
      setConfirming(null);
    },
    onError: (err: any) => {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
      setConfirming(null);
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !os) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-3">
            <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto" />
            <h1 className="text-xl font-bold">Ordem não encontrada</h1>
            <p className="text-muted-foreground text-sm">Verifique o número da OS e tente novamente.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const servicos = os.servicos || [];
  const produtos = os.produtos || [];
  const empresa = os.empresa || {};
  const cfg = statusLabels[os.status];
  const currentStepIdx = statusSteps.indexOf(os.status);
  const orcCfg = orcamentoLabels[os.orcamento_status || "pendente"];

  const subtotal = servicos.reduce((s: number, i: any) => s + (i.preco || 0), 0) +
    produtos.reduce((s: number, i: any) => s + (i.preco_unitario || 0) * (i.quantidade || 1), 0);
  const descontoTipo = os.desconto_tipo || "valor";
  const descontoValor = os.desconto_valor || 0;
  const descontoCalc = descontoTipo === "percentual" ? subtotal * (descontoValor / 100) : descontoValor;
  const total = Math.max(0, subtotal - descontoCalc);

  return (
    <div className="min-h-screen bg-muted/30 py-6 px-4">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Header */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                {empresa.logo_url ? (
                  <img src={empresa.logo_url} alt="Logo" className="h-12 w-12 rounded-lg object-contain border border-border/50 bg-background p-1" />
                ) : (
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Building2 className="h-6 w-6 text-primary" />
                  </div>
                )}
                <div>
                  <h1 className="font-bold text-base">{empresa.nome_fantasia || empresa.nome || "Assistência Técnica"}</h1>
                  {(empresa.telefone || empresa.celular) && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Phone className="h-3 w-3" />{empresa.telefone || empresa.celular}
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono text-lg font-bold text-primary">{os.numero}</p>
                {cfg && <Badge variant="secondary" className={`mt-1 ${cfg.cls}`}>{cfg.label}</Badge>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Status Progress */}
        {currentStepIdx >= 0 && (
          <Card>
            <CardContent className="p-4">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Progresso</h2>
              <div className="flex items-center justify-between gap-1">
                {statusSteps.map((step, i) => (
                  <div key={step} className="flex-1 flex flex-col items-center gap-1">
                    <div className={`h-2.5 w-full rounded-full transition-colors ${i <= currentStepIdx ? "bg-primary" : "bg-muted"}`} />
                    <span className={`text-[9px] text-center leading-tight ${i <= currentStepIdx ? "text-primary font-semibold" : "text-muted-foreground"}`}>
                      {statusStepLabels[i]}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Equipamento */}
        <Card>
          <CardContent className="p-4 space-y-3">
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Wrench className="h-3.5 w-3.5" /> Equipamento
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Equipamento" value={os.equipamento} />
              <Field label="Marca" value={os.marca || "—"} />
              <Field label="Modelo" value={os.modelo || "—"} />
              <Field label="Data de Entrada" value={new Date(os.data_entrada).toLocaleDateString("pt-BR")} />
            </div>
            <div>
              <p className="text-muted-foreground text-xs mb-0.5">Defeito Relatado</p>
              <p className="text-sm bg-muted/50 rounded-md p-2.5">{os.defeito}</p>
            </div>
          </CardContent>
        </Card>

        {/* Diagnóstico */}
        {os.diagnostico && (
          <Card>
            <CardContent className="p-4 space-y-2">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Diagnóstico Técnico</h2>
              <p className="text-sm bg-blue-50 dark:bg-blue-950/30 rounded-md p-3 border border-blue-200/50 dark:border-blue-800/50">
                {os.diagnostico}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Orçamento */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> Orçamento
              </h2>
              {orcCfg && <Badge variant="secondary" className={orcCfg.cls}>{orcCfg.label}</Badge>}
            </div>

            {servicos.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1.5">Serviços</p>
                <div className="rounded-md border border-border/50 overflow-hidden">
                  <table className="w-full text-sm">
                    <tbody>
                      {servicos.map((s: any, i: number) => (
                        <tr key={i} className="border-b border-border/30 last:border-0">
                          <td className="py-2 px-3">{s.nome}</td>
                          <td className="py-2 px-3 text-right font-mono text-sm">R$ {(s.preco || 0).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {produtos.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1.5">Peças / Produtos</p>
                <div className="rounded-md border border-border/50 overflow-hidden">
                  <table className="w-full text-sm">
                    <tbody>
                      {produtos.map((p: any, i: number) => (
                        <tr key={i} className="border-b border-border/30 last:border-0">
                          <td className="py-2 px-3">{p.nome} <span className="text-muted-foreground">x{p.quantidade || 1}</span></td>
                          <td className="py-2 px-3 text-right font-mono">R$ {((p.preco_unitario || 0) * (p.quantidade || 1)).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Total */}
            <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-4 space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-mono">R$ {subtotal.toFixed(2)}</span>
              </div>
              {descontoCalc > 0 && (
                <div className="flex justify-between text-sm text-emerald-600">
                  <span>Desconto {descontoTipo === "percentual" ? `(${descontoValor}%)` : ""}</span>
                  <span className="font-mono">- R$ {descontoCalc.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-primary/20 pt-2 flex justify-between">
                <span className="font-bold text-base">TOTAL</span>
                <span className="text-xl font-bold font-mono text-primary">R$ {total.toFixed(2)}</span>
              </div>
            </div>

            {/* Approval buttons */}
            {os.orcamento_status === "pendente" && os.status === "aguardando_aprovacao" && (
              <div className="space-y-3">
                {confirming === null ? (
                  <div className="grid grid-cols-2 gap-3">
                    <Button variant="outline" className="gap-1.5 border-red-300 text-red-600 hover:bg-red-50" onClick={() => setConfirming("reprovar")}>
                      <XCircle className="h-4 w-4" /> Reprovar
                    </Button>
                    <Button className="gap-1.5 bg-emerald-600 hover:bg-emerald-700" onClick={() => setConfirming("aprovar")}>
                      <CheckCircle2 className="h-4 w-4" /> Aprovar Orçamento
                    </Button>
                  </div>
                ) : (
                  <div className="bg-amber-50 dark:bg-amber-950/30 rounded-lg p-4 border border-amber-200/50 space-y-3">
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                      {confirming === "aprovar"
                        ? "Confirma a APROVAÇÃO do orçamento? O serviço será iniciado."
                        : "Confirma a REPROVAÇÃO do orçamento?"}
                    </p>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => setConfirming(null)} disabled={responder.isPending}>Cancelar</Button>
                      <Button
                        size="sm"
                        className={confirming === "aprovar" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"}
                        onClick={() => responder.mutate(confirming === "aprovar")}
                        disabled={responder.isPending}
                      >
                        {responder.isPending ? "Processando..." : "Confirmar"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {os.orcamento_status === "aprovado" && (
              <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-lg p-3 border border-emerald-200/50 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <p className="text-sm text-emerald-700 dark:text-emerald-300 font-medium">Orçamento aprovado pelo cliente</p>
              </div>
            )}
            {os.orcamento_status === "reprovado" && (
              <div className="bg-red-50 dark:bg-red-950/30 rounded-lg p-3 border border-red-200/50 flex items-center gap-2">
                <XCircle className="h-5 w-5 text-red-600" />
                <p className="text-sm text-red-700 dark:text-red-300 font-medium">Orçamento reprovado pelo cliente</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Previsão */}
        {os.previsao && (
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <Clock className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Previsão de Entrega</p>
                <p className="font-semibold">{new Date(os.previsao).toLocaleDateString("pt-BR")}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Garantia */}
        {os.termo_garantia && (
          <Card>
            <CardContent className="p-4 space-y-2">
              <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" /> Termo de Garantia
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">{os.termo_garantia}</p>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <p className="text-center text-[10px] text-muted-foreground pt-2 pb-6">
          Acompanhamento de Ordem de Serviço • {empresa.nome_fantasia || empresa.nome || ""}
        </p>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs mb-0.5">{label}</p>
      <p className="font-medium text-sm">{value}</p>
    </div>
  );
}
