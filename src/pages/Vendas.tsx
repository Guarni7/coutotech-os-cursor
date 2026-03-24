import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ShoppingCart, Plus, Search, MoreHorizontal, Eye, Trash2, Loader2, CheckCircle2, FileText, TruckIcon, DollarSign, CreditCard, Download } from "lucide-react";
import { useSafeDelete } from "@/hooks/useSafeDelete";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useEmpresa } from "@/hooks/useEmpresa";
import { gerarReciboVendaPdf } from "@/utils/gerarReciboVendaPdf";
import { VendaFormDialog, type VendaFormData } from "@/components/vendas/VendaFormDialog";
import { FaturarVendaDialog } from "@/components/vendas/FaturarVendaDialog";
import { ReciboPosDialog } from "@/components/vendas/ReciboPosDialog";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";
import { useAuditCrud } from "@/hooks/useAuditCrud";

const Vendas = () => {
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get("busca") || "");
  const [dialogOpen, setDialogOpen] = useState(false);
  const { deleteTarget, requestDelete, confirmDelete, cancelDelete, isDeleteOpen } = useSafeDelete<any>();
  const [faturarVenda, setFaturarVenda] = useState<any>(null);
  const [faturarItens, setFaturarItens] = useState<any[]>([]);
  const [initialProduto, setInitialProduto] = useState<any>(null);
  const [reciboPosVenda, setReciboPosVenda] = useState<any>(null);
  const { toast } = useToast();
  const { empresaId } = useAuth();
  const qc = useQueryClient();
  const { data: empresa } = useEmpresa();
  const { page } = useTipoEmpresaConfig();
  const pc = page("vendas");
  const { logInsert, logDelete, logAction } = useAuditCrud();

  const { data: vendas = [], isLoading } = useQuery({
    queryKey: ["vendas", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase.from("vendas").select("*").eq("empresa_id", empresaId!).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createMut = useMutation({
    mutationFn: async (formData: VendaFormData) => {
      const total = formData.itens.reduce((sum, i) => sum + i.quantidade * i.preco_unitario, 0);
      const numero = `VND-${Date.now().toString().slice(-6)}`;
      
      const { data: venda, error } = await supabase
        .from("vendas")
        .insert({
          numero,
          cliente_id: formData.cliente_id || null,
          cliente_nome: formData.cliente_nome,
          total,
          pagamento: formData.pagamento || null,
          status_entrega: formData.status_entrega || "nenhum",
          empresa_id: empresaId,
        })
        .select()
        .single();
      if (error) throw error;

      if (formData.itens.length > 0) {
        const { error: itensErr } = await supabase.from("venda_itens").insert(
          formData.itens.map(i => ({
            venda_id: venda.id,
            produto_id: i.produto_id || null,
            nome: i.nome,
            quantidade: i.quantidade,
            preco_unitario: i.preco_unitario,
          }))
        );
        if (itensErr) throw itensErr;

        for (const item of formData.itens) {
          if (item.produto_id) {
            const { data: prod } = await supabase.from("produtos").select("estoque").eq("id", item.produto_id).single();
            if (prod) {
              await supabase.from("produtos").update({ estoque: Math.max(0, (prod.estoque || 0) - item.quantidade) }).eq("id", item.produto_id);
            }
          }
        }
      }

      await supabase.from("movimentacoes_financeiras" as any).insert({
        empresa_id: empresaId,
        tipo: "receita",
        categoria: "venda",
        descricao: `Venda ${numero} - ${formData.cliente_nome}`,
        valor: total,
        data: new Date().toISOString(),
        referencia_tipo: "venda",
        referencia_id: venda.id,
      });

      return venda;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vendas"] });
      qc.invalidateQueries({ queryKey: ["produtos"] });
      qc.invalidateQueries({ queryKey: ["movimentacoes"] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("venda_itens").delete().eq("venda_id", id);
      const { error } = await supabase.from("vendas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendas"] }),
  });

  const handleOpenFaturar = async (venda: any) => {
    const { data: itens } = await supabase.from("venda_itens").select("*").eq("venda_id", venda.id);
    setFaturarItens(itens || []);
    setFaturarVenda(venda);
  };

  const handleUpdateEntrega = async (id: string, status_entrega: string) => {
    try {
      await supabase.from("vendas").update({ status_entrega } as any).eq("id", id);
      qc.invalidateQueries({ queryKey: ["vendas"] });
      toast({ title: `Entrega: ${status_entrega}` });
    } catch {
      toast({ title: "Erro ao atualizar entrega", variant: "destructive" });
    }
  };

  const handleMarkPending = async (id: string) => {
    try {
      await supabase.from("vendas").update({ status: "pendente" } as any).eq("id", id);
      qc.invalidateQueries({ queryKey: ["vendas"] });
      toast({ title: "Venda marcada como pendente." });
    } catch {
      toast({ title: "Erro ao atualizar", variant: "destructive" });
    }
  };

  const handleGerarRecibo = (v: any) => {
    const isPaga = v.status === "concluida" || v.status === "paga";
    if (!isPaga) {
      toast({
        title: "Venda não faturada",
        description: "É necessário faturar a venda antes de gerar o recibo.",
        variant: "destructive",
      });
      return;
    }
    gerarReciboVendaPdf(v, empresa);
  };

  const filtered = vendas.filter((v: any) =>
    (v.numero || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (v.cliente_nome || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (formData: VendaFormData) => {
    try {
      const result = await createMut.mutateAsync(formData);
      if (result) logInsert("vendas", result.id, { numero: result.numero, cliente_nome: formData.cliente_nome, total: formData.itens.reduce((s, i) => s + i.quantidade * i.preco_unitario, 0) });
      toast({ title: "Venda registrada!" });
      setDialogOpen(false);
      setInitialProduto(null);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const handleDelete = () => {
    const target = deleteTarget;
    confirmDelete(
      async (id) => {
        await deleteMut.mutateAsync(id);
        if (target) logDelete("vendas", id, { numero: target.numero, cliente_nome: target.cliente_nome });
      },
      (item) => `Venda ${item.numero}`
    );
  };

  const openWithProduct = (produto: { id: string; nome: string; preco_venda: number }) => {
    setInitialProduto(produto);
    setDialogOpen(true);
  };

  const produtoParam = searchParams.get("produto_id");
  const produtoNomeParam = searchParams.get("produto_nome");
  const produtoPrecoParam = searchParams.get("produto_preco");
  const [urlParamHandled, setUrlParamHandled] = useState(false);

  if (produtoParam && produtoNomeParam && !dialogOpen && !initialProduto && !urlParamHandled) {
    setUrlParamHandled(true);
    setInitialProduto({
      id: produtoParam,
      nome: produtoNomeParam,
      preco_venda: parseFloat(produtoPrecoParam || "0"),
    });
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary"><ShoppingCart className="h-5 w-5" /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{pc.title}</h1>
            <p className="text-sm text-muted-foreground">{pc.description}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => {
            const ws = XLSX.utils.json_to_sheet(vendas.map((v: any) => ({
              Número: v.numero, Cliente: v.cliente_nome, Total: Number(v.total).toFixed(2),
              Pagamento: v.pagamento || "", Status: v.status, Entrega: v.status_entrega,
              Data: new Date(v.created_at).toLocaleDateString("pt-BR"),
            })));
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Vendas");
            XLSX.writeFile(wb, `vendas-${new Date().toISOString().slice(0,10)}.xlsx`);
          }}><Download className="h-3.5 w-3.5" />Exportar</Button>
          <Button size="sm" className="gap-1.5" onClick={() => { setInitialProduto(null); setDialogOpen(true); }}>
            <Plus className="h-3.5 w-3.5" />Nova Venda
          </Button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input placeholder="Buscar venda..." className="h-8 pl-8 text-sm bg-secondary border-border/50" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
      </div>

      <Card className="glass-card">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Código</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Cliente</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Total</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">Forma Pgto.</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden sm:table-cell">Data</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden sm:table-cell">Pagamento</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">Entrega</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((v: any) => {
                    const isPaga = v.status === "concluida" || v.status === "paga";
                    return (
                      <tr key={v.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-primary font-medium">{v.numero}</td>
                        <td className="py-3 px-4 font-medium">{v.cliente_nome}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-medium">R$ {(v.total || 0).toFixed(2)}</td>
                        <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">{v.pagamento || "—"}</td>
                        <td className="py-3 px-4 font-mono text-xs text-muted-foreground hidden sm:table-cell">{new Date(v.created_at).toLocaleDateString("pt-BR")}</td>
                        <td className="py-3 px-4 text-center hidden sm:table-cell">
                          <Badge variant="secondary" className={
                            isPaga ? "bg-emerald-100 text-emerald-700 text-[10px]" : "bg-amber-100 text-amber-700 text-[10px]"
                          }>
                            {isPaga ? "Paga" : "Pendente"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-center hidden md:table-cell">
                          <Badge variant="outline" className={`text-[10px] ${
                            v.status_entrega === "entregue" ? "border-emerald-300 text-emerald-700" :
                            v.status_entrega === "enviado" ? "border-blue-300 text-blue-700" :
                            v.status_entrega === "pendente" ? "border-amber-300 text-amber-700" :
                            "border-border text-muted-foreground"
                          }`}>
                            {v.status_entrega === "entregue" ? "Entregue" :
                             v.status_entrega === "enviado" ? "Enviado" :
                             v.status_entrega === "pendente" ? "Pendente" : "—"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <div className="px-2 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                <CreditCard className="h-3 w-3" />Pagamento
                              </div>
                              {!isPaga && (
                                <DropdownMenuItem onClick={() => handleOpenFaturar(v)} className="text-emerald-600 font-medium">
                                  <DollarSign className="h-3.5 w-3.5 mr-2" />Faturar Venda
                                </DropdownMenuItem>
                              )}
                              {isPaga && (
                                <DropdownMenuItem onClick={() => handleMarkPending(v.id)}>
                                  <Eye className="h-3.5 w-3.5 mr-2" />Reverter p/ Pendente
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => handleGerarRecibo(v)}>
                                <FileText className="h-3.5 w-3.5 mr-2" />Gerar Recibo
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <div className="px-2 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                                <TruckIcon className="h-3 w-3" />Status da Entrega
                              </div>
                              <DropdownMenuItem onClick={() => handleUpdateEntrega(v.id, "pendente")}>
                                <TruckIcon className="h-3.5 w-3.5 mr-2" />Aguardando Envio
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleUpdateEntrega(v.id, "enviado")}>
                                <TruckIcon className="h-3.5 w-3.5 mr-2" />Enviado
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleUpdateEntrega(v.id, "entregue")} className="text-emerald-600">
                                <TruckIcon className="h-3.5 w-3.5 mr-2" />Entregue
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive" onClick={() => requestDelete(v)}><Trash2 className="h-3.5 w-3.5 mr-2" />Excluir</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && !isLoading && (
                    <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">Nenhuma venda encontrada.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <VendaFormDialog
        open={dialogOpen}
        onOpenChange={(v) => { setDialogOpen(v); if (!v) setInitialProduto(null); }}
        onSubmit={handleSubmit}
        loading={createMut.isPending}
        initialProduto={initialProduto}
      />

      <FaturarVendaDialog
        open={!!faturarVenda}
        onOpenChange={(v) => { if (!v) { setFaturarVenda(null); setFaturarItens([]); } }}
        venda={faturarVenda}
        itens={faturarItens}
        empresa={empresa}
        onFaturado={(v) => setReciboPosVenda(v)}
      />

      <ReciboPosDialog
        open={!!reciboPosVenda}
        onOpenChange={(v) => { if (!v) setReciboPosVenda(null); }}
        venda={reciboPosVenda}
        empresa={empresa}
      />

      <AlertDialog open={isDeleteOpen} onOpenChange={v => { if (!v) cancelDelete(); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {deleteTarget?.numero}?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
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

export default Vendas;
