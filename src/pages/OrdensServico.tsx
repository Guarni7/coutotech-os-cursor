import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { ClipboardList, Plus, Search, MoreHorizontal, Eye, Edit, Trash2, Printer, Loader2, Receipt, ArrowRightLeft, Download, Upload } from "lucide-react";
import { useSafeDelete } from "@/hooks/useSafeDelete";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { OrdemFormDialog } from "@/components/os/OrdemFormDialog";
import { OrdemDetalhesDialog } from "@/components/os/OrdemDetalhesDialog";
import { FaturarDialog } from "@/components/os/FaturarDialog";
import { AlterarStatusDialog } from "@/components/os/AlterarStatusDialog";
import { NotificacaoFinalizadaDialog } from "@/components/os/NotificacaoFinalizadaDialog";
import { gerarPdfOS, gerarPdfOSBlob } from "@/utils/gerarPdfOS";
import { gerarReciboPdf } from "@/utils/gerarReciboPdf";
import { useOrdens, useCreateOrdem, useUpdateOrdem, useDeleteOrdem, useOrdemDetalhes, useFaturarOrdem } from "@/hooks/useOrdensData";
import { useQueryClient } from "@tanstack/react-query";
import { useEmpresa } from "@/hooks/useEmpresa";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import { LimitReachedAlert } from "@/components/LimitReachedAlert";
import { useNotificacaoConfig } from "@/hooks/useNotificacaoConfig";
import type { Tables } from "@/integrations/supabase/types";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";
import { useAuditCrud } from "@/hooks/useAuditCrud";

const statusConfig: Record<string, { label: string; cls: string }> = {
  recebido: { label: "Recebido", cls: "bg-primary/15 text-primary" },
  analise: { label: "Em Análise", cls: "bg-blue-100 text-blue-700" },
  aguardando_aprovacao: { label: "Aguard. Aprovação", cls: "bg-amber-100 text-amber-700" },
  manutencao: { label: "Em Manutenção", cls: "bg-cyan-100 text-cyan-700" },
  finalizado: { label: "Finalizado", cls: "bg-emerald-100 text-emerald-700" },
  // Legacy statuses
  aberta: { label: "Aberta", cls: "bg-primary/15 text-primary" },
  andamento: { label: "Em Andamento", cls: "bg-cyan-100 text-cyan-700" },
  aguardando: { label: "Aguardando", cls: "bg-amber-100 text-amber-700" },
  finalizada: { label: "Finalizada", cls: "bg-emerald-100 text-emerald-700" },
  entregue: { label: "Entregue", cls: "bg-muted text-muted-foreground" },
};

const mainStatuses = ["recebido", "analise", "aguardando_aprovacao", "manutencao", "finalizado"];

const OrdensServicoPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const ordemIdParam = searchParams.get("id") || "";
  const tsParam = searchParams.get("_t") || "";
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("todas");
  const [formOpen, setFormOpen] = useState(false);
  const [editingOrdem, setEditingOrdem] = useState<Tables<"ordens_servico"> | null>(null);
  const [detalhesOrdemId, setDetalhesOrdemId] = useState<string | null>(null);
  const { deleteTarget, requestDelete, confirmDelete, cancelDelete, isDeleteOpen } = useSafeDelete<Tables<"ordens_servico">>();
  const [pdfTarget, setPdfTarget] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<string | null>(null);
  const [faturarTarget, setFaturarTarget] = useState<Tables<"ordens_servico"> | null>(null);
  const [reciboTarget, setReciboTarget] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<Tables<"ordens_servico"> | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  // Notification state
  const [notifTarget, setNotifTarget] = useState<{
    ordem: Tables<"ordens_servico">;
    newStatus: string;
    telefone: string | null;
    email: string | null;
  } | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { empresaId } = useAuth();
  const { canCreateOrdem, limits, usage } = usePlanLimits();
  const { config: notifConfig } = useNotificacaoConfig();
  const { page } = useTipoEmpresaConfig();
  const pc = page("ordens");
  const { logInsert, logUpdate, logDelete, logAction } = useAuditCrud();

  const { data: ordens = [], isLoading } = useOrdens(empresaId);
  const { data: empresa } = useEmpresa();
  const createOrdem = useCreateOrdem();
  const updateOrdem = useUpdateOrdem();
  const deleteOrdem = useDeleteOrdem();
  const faturarOrdem = useFaturarOrdem();

  const { data: editDetalhes, isFetching: editDetalhesFetching } = useOrdemDetalhes(editingOrdem?.id || null);
  const { data: pdfDetalhes } = useOrdemDetalhes(pdfTarget);
  const { data: printDetalhes } = useOrdemDetalhes(printTarget);
  const { data: reciboDetalhes } = useOrdemDetalhes(reciboTarget);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { todas: ordens.length };
    for (const key of Object.keys(statusConfig)) counts[key] = ordens.filter((o) => o.status === key).length;
    return counts;
  }, [ordens]);

  // Auto-open detail dialog when arriving from global search with id param
  useEffect(() => {
    if (ordemIdParam) {
      setActiveTab("todas");
      setSearchTerm("");
      setDetalhesOrdemId(ordemIdParam);
      // Clear URL params so refresh doesn't re-open the dialog
      setSearchParams({}, { replace: true });
    }
  }, [ordemIdParam, tsParam]);

  // Open edit form only after details (services/products) have loaded
  useEffect(() => {
    if (editingOrdem && editDetalhes && !editDetalhesFetching && !formOpen) {
      setFormOpen(true);
    }
  }, [editingOrdem, editDetalhes, editDetalhesFetching]);

  const filtered = ordens.filter((o) => {
    const term = searchTerm.toLowerCase().trim();

    const matchSearch = !term ||
      o.numero.toLowerCase().includes(term) ||
      o.cliente_nome.toLowerCase().includes(term) ||
      o.equipamento.toLowerCase().includes(term) ||
      (o.defeito || "").toLowerCase().includes(term) ||
      (o.tecnico || "").toLowerCase().includes(term) ||
      (o.cliente_telefone || "").toLowerCase().includes(term) ||
      (o.marca || "").toLowerCase().includes(term) ||
      (o.modelo || "").toLowerCase().includes(term) ||
      (o.diagnostico || "").toLowerCase().includes(term);

    const matchTab = activeTab === "todas" || o.status === activeTab;
    return matchSearch && matchTab;
  });

  const handleCreate = async (form: any, servicos: any[], produtos: any[]) => {
    const numero = `OS-${Date.now().toString().slice(-6)}`;

    try {
      await createOrdem.mutateAsync({
        ordem: {
          numero,
          cliente_id: form.cliente_id || null,
          cliente_nome: form.cliente_nome,
          cliente_telefone: form.cliente_telefone || null,
          equipamento: form.equipamento,
          marca: form.marca || null,
          modelo: form.modelo || null,
          numero_serie: form.numero_serie || null,
          acessorios: form.acessorios || null,
          senha_equipamento: form.senha_equipamento || null,
          defeito: form.defeito,
          diagnostico: form.diagnostico || null,
          observacoes: form.observacoes || null,
          tecnico: form.tecnico || null,
          status: "recebido",
          valor: (() => {
            const sub = servicos.reduce((s: number, i: any) => s + i.preco, 0) + produtos.reduce((s: number, i: any) => s + i.preco_unitario * i.quantidade, 0);
            const desc = form.desconto_tipo === "percentual" ? sub * (form.desconto_valor / 100) : (form.desconto_valor || 0);
            return Math.max(0, sub - desc);
          })(),
          desconto_tipo: form.desconto_tipo || "valor",
          desconto_valor: form.desconto_valor || 0,
          termo_garantia: form.termo_garantia || null,
          previsao: form.previsao || null,
          empresa_id: empresaId,
        } as any,
        servicos,
        produtos,
      });
      setFormOpen(false);
      setActiveTab("todas");
      toast({ title: "OS criada!", description: `Ordem ${numero} aberta com sucesso.` });
      // Log creation - get created id from invalidated cache
      const cachedOrdens = queryClient.getQueryData<any[]>(["ordens_servico"]);
      const created = cachedOrdens?.find((o: any) => o.numero === numero);
      if (created) logInsert("ordens_servico", created.id, { numero, cliente_nome: form.cliente_nome, equipamento: form.equipamento });
    } catch (err: any) {
      toast({ title: "Erro ao criar OS", description: err.message, variant: "destructive" });
    }
  };

  const handleUpdate = async (form: any, servicos: any[], produtos: any[]) => {
    if (!editingOrdem) return;
    try {
      await updateOrdem.mutateAsync({
        id: editingOrdem.id,
        ordem: {
          cliente_id: form.cliente_id || null,
          cliente_nome: form.cliente_nome,
          cliente_telefone: form.cliente_telefone || null,
          equipamento: form.equipamento,
          marca: form.marca || null,
          modelo: form.modelo || null,
          numero_serie: form.numero_serie || null,
          acessorios: form.acessorios || null,
          senha_equipamento: form.senha_equipamento || null,
          defeito: form.defeito,
          diagnostico: form.diagnostico || null,
          observacoes: form.observacoes || null,
          status: form.status || editingOrdem.status,
          valor: (() => {
            const sub = servicos.reduce((s: number, i: any) => s + i.preco, 0) + produtos.reduce((s: number, i: any) => s + i.preco_unitario * i.quantidade, 0);
            const desc = form.desconto_tipo === "percentual" ? sub * (form.desconto_valor / 100) : (form.desconto_valor || 0);
            return Math.max(0, sub - desc);
          })(),
          desconto_tipo: form.desconto_tipo || "valor",
          desconto_valor: form.desconto_valor || 0,
          termo_garantia: form.termo_garantia || null,
          previsao: form.previsao || null,
        } as any,
        servicos,
        produtos,
      });
      setEditingOrdem(null);
      setFormOpen(false);
      toast({ title: "OS atualizada!", description: `${editingOrdem.numero} editada com sucesso.` });
    } catch (err: any) {
      toast({ title: "Erro ao atualizar", description: err.message, variant: "destructive" });
    }
  };

  const handleDelete = () => {
    const target = deleteTarget;
    confirmDelete(
      async (id) => {
        await deleteOrdem.mutateAsync(id);
        if (target) logDelete("ordens_servico", id, { numero: target.numero, cliente_nome: target.cliente_nome });
      },
      (item) => `OS ${item.numero}`
    );
  };

  const handlePdf = (o: Tables<"ordens_servico">) => {
    setPdfTarget(o.id);
  };

  const handleFaturar = async (formaPagamento: string) => {
    if (!faturarTarget) return;
    try {
      await faturarOrdem.mutateAsync({
        ordemId: faturarTarget.id,
        formaPagamento,
        empresaId,
        clienteId: faturarTarget.cliente_id,
        clienteNome: faturarTarget.cliente_nome,
        valor: faturarTarget.valor || 0,
      });
      toast({ title: "OS faturada!", description: `${faturarTarget.numero} paga e venda gerada com sucesso.` });
      logAction("FATURAMENTO_OS", "ordens_servico", faturarTarget.id, {
        forma_pagamento: formaPagamento,
        valor: faturarTarget.valor,
        numero: faturarTarget.numero,
      });
      // Trigger recibo PDF
      setReciboTarget(faturarTarget.id);
      setFaturarTarget(null);
    } catch (err: any) {
      toast({ title: "Erro ao faturar", description: err.message, variant: "destructive" });
    }
  };

  useEffect(() => {
    if (pdfTarget && pdfDetalhes?.ordem) {
      gerarPdfOS(pdfDetalhes.ordem, pdfDetalhes.servicos, pdfDetalhes.produtos, empresa);
      setPdfTarget(null);
    }
  }, [pdfTarget, pdfDetalhes, empresa]);

  useEffect(() => {
    if (reciboTarget && reciboDetalhes?.ordem) {
      (async () => {
        try {
          await gerarReciboPdf(reciboDetalhes.ordem, reciboDetalhes.servicos, reciboDetalhes.produtos, empresa);
        } catch (err) {
          console.error("Erro ao gerar recibo:", err);
          toast({ title: "Erro ao gerar recibo", description: "Não foi possível gerar o recibo PDF.", variant: "destructive" });
        }
        setReciboTarget(null);
      })();
    }
  }, [reciboTarget, reciboDetalhes, empresa]);

  useEffect(() => {
    if (printTarget && printDetalhes?.ordem) {
      (async () => {
        try {
          const blob = await gerarPdfOSBlob(printDetalhes.ordem, printDetalhes.servicos, printDetalhes.produtos, empresa);
          const url = URL.createObjectURL(blob);
          const printWindow = window.open(url, "_blank");
          if (printWindow) {
            printWindow.addEventListener("load", () => {
              printWindow.print();
            });
          }
        } catch (err) {
          toast({ title: "Erro ao imprimir", description: "Não foi possível gerar o documento.", variant: "destructive" });
        }
        setPrintTarget(null);
      })();
    }
  }, [printTarget, printDetalhes, empresa]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary"><ClipboardList className="h-5 w-5" /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{pc.title}</h1>
            <p className="text-sm text-muted-foreground">{pc.description}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => {
            const ws = XLSX.utils.json_to_sheet((ordens || []).map((o: any) => ({
              Número: o.numero, Cliente: o.cliente_nome, Equipamento: o.equipamento,
              Marca: o.marca || "", Modelo: o.modelo || "", Defeito: o.defeito,
              Status: statusConfig[o.status]?.label || o.status, Técnico: o.tecnico || "",
              "Data Entrada": new Date(o.data_entrada).toLocaleDateString("pt-BR"),
              Valor: o.valor ? Number(o.valor).toFixed(2) : "",
            })));
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Ordens");
            XLSX.writeFile(wb, `ordens-servico-${new Date().toISOString().slice(0,10)}.xlsx`);
          }}><Download className="h-3.5 w-3.5" />Exportar</Button>
          <Button size="sm" className="gap-1.5" disabled={!canCreateOrdem} onClick={() => { setEditingOrdem(null); setFormOpen(true); }}><Plus className="h-3.5 w-3.5" />{pc.newButtonLabel}</Button>
        </div>
      </div>

      {!canCreateOrdem && limits.maxOrdensMes !== null && (
        <LimitReachedAlert resource="ordens de serviço este mês" current={usage.ordensMes} max={limits.maxOrdensMes} />
      )}

      {/* Status cards */}
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {mainStatuses.map((key) => {
          const cfg = statusConfig[key];
          return (
            <Card key={key} className={`cursor-pointer transition-all hover:shadow-md ${activeTab === key ? "ring-1 ring-primary shadow-md" : ""}`} onClick={() => setActiveTab(key)}>
              <CardContent className="p-3 text-center">
                <p className={`text-lg font-bold font-mono ${cfg.cls.split(" ")[1]}`}>{statusCounts[key] || 0}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{cfg.label}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Tabs + search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
          <TabsList className="bg-secondary/50 h-8">
            <TabsTrigger value="todas" className="text-xs h-6">Todas ({statusCounts.todas})</TabsTrigger>
            <TabsTrigger value="recebido" className="text-xs h-6">Recebidos</TabsTrigger>
            <TabsTrigger value="analise" className="text-xs h-6">Em Análise</TabsTrigger>
            <TabsTrigger value="manutencao" className="text-xs h-6">Manutenção</TabsTrigger>
            <TabsTrigger value="finalizado" className="text-xs h-6">Finalizados</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input placeholder={pc.searchPlaceholder} className="h-8 pl-8 w-48 text-sm bg-secondary border-border/50" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">OS</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Cliente</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">Equipamento</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Técnico</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Status</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden sm:table-cell">Valor</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden sm:table-cell">Entrada</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o) => {
                    const cfg = statusConfig[o.status];
                    return (
                      <tr key={o.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs font-medium text-primary">
                          <span className="flex items-center gap-1.5">
                            {o.numero}
                            {(o as any).faturado && <Badge variant="secondary" className="text-[9px] bg-emerald-100 text-emerald-700">Pago</Badge>}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium">{o.cliente_nome}</td>
                        <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">{o.equipamento}</td>
                        <td className="py-3 px-4 text-muted-foreground hidden lg:table-cell">{o.tecnico || "—"}</td>
                        <td className="py-3 px-4"><Badge variant="secondary" className={`text-[10px] ${cfg?.cls}`}>{cfg?.label || o.status}</Badge></td>
                        <td className="py-3 px-4 text-right font-mono text-xs hidden sm:table-cell">R$ {(o.valor || 0).toFixed(2)}</td>
                        <td className="py-3 px-4 font-mono text-xs text-muted-foreground hidden sm:table-cell">{new Date(o.data_entrada).toLocaleDateString("pt-BR")}</td>
                        <td className="py-3 px-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setDetalhesOrdemId(o.id)}><Eye className="h-3.5 w-3.5 mr-2" />Visualizar</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setStatusTarget(o)}><ArrowRightLeft className="h-3.5 w-3.5 mr-2" />Alterar Status</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setEditingOrdem(o); }}><Edit className="h-3.5 w-3.5 mr-2" />Editar</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handlePdf(o)}><Download className="h-3.5 w-3.5 mr-2" />Exportar PDF</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setPrintTarget(o.id)}><Printer className="h-3.5 w-3.5 mr-2" />Imprimir OS</DropdownMenuItem>
                              {!(o as any).faturado && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem onClick={() => setFaturarTarget(o)} className="text-emerald-600">
                                    <Receipt className="h-3.5 w-3.5 mr-2" />Faturar
                                  </DropdownMenuItem>
                                </>
                              )}
                              {(o as any).faturado && (
                                <DropdownMenuItem onClick={() => setReciboTarget(o.id)}>
                                  <Receipt className="h-3.5 w-3.5 mr-2" />Reimprimir Recibo
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive" onClick={() => requestDelete(o)}><Trash2 className="h-3.5 w-3.5 mr-2" />Excluir</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && !isLoading && (
                    <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">Nenhuma ordem encontrada.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-4 py-3 border-t border-border/50">
            <p className="text-xs text-muted-foreground">Mostrando {filtered.length} de {ordens.length} ordens</p>
          </div>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <OrdemFormDialog
        open={formOpen}
        onOpenChange={(v) => {
          setFormOpen(v);
          if (!v) setEditingOrdem(null);
        }}
        onSave={editingOrdem ? handleUpdate : handleCreate}
        initialData={editingOrdem}
        initialServicos={editDetalhes?.servicos?.map((s) => ({ servico_id: s.servico_id || undefined, nome: s.nome, preco: s.preco || 0 }))}
        initialProdutos={editDetalhes?.produtos?.map((p) => ({ produto_id: p.produto_id || undefined, nome: p.nome, quantidade: p.quantidade || 1, preco_unitario: p.preco_unitario || 0 }))}
        isSubmitting={createOrdem.isPending || updateOrdem.isPending}
      />

      <FaturarDialog
        open={!!faturarTarget}
        onOpenChange={(v) => { if (!v) setFaturarTarget(null); }}
        ordem={faturarTarget}
        onConfirm={handleFaturar}
        isSubmitting={faturarOrdem.isPending}
      />

      <OrdemDetalhesDialog
        ordemId={detalhesOrdemId}
        open={!!detalhesOrdemId}
        onOpenChange={(v) => { if (!v) setDetalhesOrdemId(null); }}
      />

      <AlterarStatusDialog
        open={!!statusTarget}
        onOpenChange={(v) => { if (!v) setStatusTarget(null); }}
        ordemNumero={statusTarget?.numero || ""}
        currentStatus={statusTarget?.status || ""}
        isSubmitting={statusUpdating}
        onConfirm={async (newStatus) => {
          if (!statusTarget) return;
          setStatusUpdating(true);
          try {
            const { error } = await supabase.from("ordens_servico").update({ status: newStatus } as any).eq("id", statusTarget.id);
            if (error) throw error;
            logAction("ALTEROU_STATUS", "ordens_servico", statusTarget.id, { status: newStatus }, { status: statusTarget.status });
            toast({ title: "Status atualizado!", description: `${statusTarget.numero} → ${newStatus}` });

            // Check if should trigger notification
            if (notifConfig.ativo && notifConfig.gatilhos.includes(newStatus)) {
              // Fetch client contact info
              let telefone: string | null = statusTarget.cliente_telefone || null;
              let email: string | null = null;

              if (statusTarget.cliente_id) {
                const { data: cliente } = await supabase
                  .from("clientes")
                  .select("telefone, email")
                  .eq("id", statusTarget.cliente_id)
                  .maybeSingle();
                if (cliente) {
                  telefone = cliente.telefone || telefone;
                  email = cliente.email || null;
                }
              }

              setNotifTarget({
                ordem: { ...statusTarget, status: newStatus },
                newStatus,
                telefone,
                email,
              });
            }

            setStatusTarget(null);
            queryClient.invalidateQueries({ queryKey: ["ordens_servico"] });
          } catch (err: any) {
            toast({ title: "Erro ao atualizar status", description: err.message, variant: "destructive" });
          } finally {
            setStatusUpdating(false);
          }
        }}
      />

      <NotificacaoFinalizadaDialog
        open={!!notifTarget}
        onOpenChange={(v) => { if (!v) setNotifTarget(null); }}
        ordem={notifTarget?.ordem || null}
        clienteTelefone={notifTarget?.telefone}
        clienteEmail={notifTarget?.email}
        canal={notifConfig.canal as "whatsapp" | "email" | "ambos"}
        statusLabel={
          notifTarget?.newStatus === "finalizado" ? "Finalizado ✅" :
          notifTarget?.newStatus === "entregue" ? "Entregue 📦" :
          notifTarget?.newStatus === "pronto_retirada" ? "Pronto para Retirada 🔔" :
          notifTarget?.newStatus || ""
        }
        empresa={empresa || null}
      />

      <AlertDialog open={isDeleteOpen} onOpenChange={(v) => { if (!v) cancelDelete(); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {deleteTarget?.numero}?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita. A ordem será removida permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default OrdensServicoPage;
