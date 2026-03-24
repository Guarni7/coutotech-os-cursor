import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Package, Plus, Search, AlertTriangle, MoreHorizontal, Edit, Trash2, Loader2, Upload, ShoppingCart, Download } from "lucide-react";
import * as XLSX from "xlsx";
import { useSafeDelete } from "@/hooks/useSafeDelete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";
import { ImportDialog } from "@/components/ImportDialog";
import { useAuditCrud } from "@/hooks/useAuditCrud";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";

const estoqueStatus = (estoque: number, min: number) => {
  if (estoque === 0) return { label: "Sem estoque", cls: "bg-destructive/15 text-destructive" };
  if (estoque <= min) return { label: "Estoque baixo", cls: "bg-warning/15 text-warning" };
  return { label: "Normal", cls: "bg-success/15 text-success" };
};

const Produtos = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const idParam = searchParams.get("id") || "";
  const tsParam = searchParams.get("_t") || "";
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Tables<"produtos"> | null>(null);
  const { deleteTarget, requestDelete, confirmDelete, cancelDelete, isDeleteOpen } = useSafeDelete<Tables<"produtos">>();
  const [form, setForm] = useState({ nome: "", codigo: "", categoria: "", preco_custo: "", preco_venda: "", estoque: "", estoque_minimo: "" });
  const [importOpen, setImportOpen] = useState(false);

  // Initial stock entry toggle
  const [comEstoqueInicial, setComEstoqueInicial] = useState(false);
  const [estoqueInicialForm, setEstoqueInicialForm] = useState({ fornecedor_id: "", valor_compra: "", data_compra: new Date().toISOString().split("T")[0] });

  const { toast } = useToast();
  const { empresaId } = useAuth();
  const qc = useQueryClient();
  const { logInsert, logUpdate, logDelete } = useAuditCrud();
  const { page } = useTipoEmpresaConfig();
  const pc = page("produtos");

  const { data: produtos = [], isLoading } = useQuery({
    queryKey: ["produtos", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase.from("produtos").select("*").eq("empresa_id", empresaId!).order("nome");
      if (error) throw error;
      return data;
    },
  });

  const { data: fornecedores = [] } = useQuery({
    queryKey: ["fornecedores", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase.from("fornecedores").select("id, nome").eq("empresa_id", empresaId!).order("nome");
      if (error) throw error;
      return data;
    },
  });

  const createMut = useMutation({
    mutationFn: async (p: any) => {
      const { data, error } = await supabase.from("produtos").insert(p).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["produtos"] }),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, ...p }: any) => {
      const { error } = await supabase.from("produtos").update(p).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["produtos"] }),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("produtos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["produtos"] }),
  });

  // Auto-open edit dialog when arriving from global search
  useEffect(() => {
    if (idParam && produtos.length > 0) {
      const found = produtos.find(p => p.id === idParam);
      if (found) openEdit(found);
    }
  }, [idParam, tsParam, produtos]);

  const filtered = produtos.filter(p => {
    const term = searchTerm.toLowerCase();
    return !term ||
      p.nome.toLowerCase().includes(term) ||
      (p.codigo || "").toLowerCase().includes(term) ||
      (p.categoria || "").toLowerCase().includes(term);
  });

  const openNew = () => {
    setEditing(null);
    setForm({ nome: "", codigo: "", categoria: "", preco_custo: "", preco_venda: "", estoque: "", estoque_minimo: "" });
    setComEstoqueInicial(false);
    setEstoqueInicialForm({ fornecedor_id: "", valor_compra: "", data_compra: new Date().toISOString().split("T")[0] });
    setDialogOpen(true);
  };

  const openEdit = (p: Tables<"produtos">) => {
    setEditing(p);
    setForm({
      nome: p.nome, codigo: p.codigo || "", categoria: p.categoria || "",
      preco_custo: String(p.preco_custo || ""), preco_venda: String(p.preco_venda || ""),
      estoque: String(p.estoque || ""), estoque_minimo: String(p.estoque_minimo || ""),
    });
    setComEstoqueInicial(false);
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const estoqueQtd = parseInt(form.estoque) || 0;
    const payload = {
      nome: form.nome, codigo: form.codigo || null, categoria: form.categoria || null,
      preco_custo: parseFloat(form.preco_custo) || 0, preco_venda: parseFloat(form.preco_venda) || 0,
      estoque: comEstoqueInicial && !editing ? estoqueQtd : (editing ? estoqueQtd : 0),
      estoque_minimo: parseInt(form.estoque_minimo) || 5,
    };
    try {
      if (editing) {
        const oldData = { nome: editing.nome, preco_custo: editing.preco_custo, preco_venda: editing.preco_venda, estoque: editing.estoque, categoria: editing.categoria };
        await updateMut.mutateAsync({ id: editing.id, ...payload });
        logUpdate("produtos", editing.id, oldData, payload);
        toast({ title: "Produto atualizado!" });
      } else {
        const newProd = await createMut.mutateAsync({ ...payload, empresa_id: empresaId });
        if (newProd) logInsert("produtos", newProd.id, payload);

        // If initial stock option is enabled, create stock entry + financial record
        if (comEstoqueInicial && estoqueQtd > 0 && newProd) {
          const valorCompra = parseFloat(estoqueInicialForm.valor_compra) || 0;
          const fornecedorId = estoqueInicialForm.fornecedor_id || null;

          // Create stock entry
          const { data: entrada } = await supabase.from("entradas_estoque").insert({
            empresa_id: empresaId,
            produto_id: newProd.id,
            fornecedor_id: fornecedorId,
            quantidade: estoqueQtd,
            valor_compra: valorCompra,
            data_compra: estoqueInicialForm.data_compra,
            observacoes: "Estoque inicial do cadastro do produto",
          }).select().single();

          // If there's a cost value, create financial record
          if (valorCompra > 0 && entrada) {
            const fornNome = fornecedores.find(f => f.id === fornecedorId)?.nome || "";
            await supabase.from("movimentacoes_financeiras").insert({
              empresa_id: empresaId,
              tipo: "despesa",
              categoria: "compra_estoque",
              descricao: `Estoque inicial: ${estoqueQtd}x ${form.nome}${fornNome ? ` - ${fornNome}` : ""}`,
              valor: valorCompra,
              data: estoqueInicialForm.data_compra,
              referencia_tipo: "entrada_estoque",
              referencia_id: entrada.id,
              fornecedor_id: fornecedorId,
            });
          }

          qc.invalidateQueries({ queryKey: ["entradas_estoque"] });
          qc.invalidateQueries({ queryKey: ["movimentacoes"] });
        }

        toast({
          title: "Produto cadastrado!",
          description: comEstoqueInicial && estoqueQtd > 0
            ? "Produto criado com entrada de estoque inicial."
            : "O produto foi adicionado ao cadastro.",
        });
      }
      setDialogOpen(false);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const handleDelete = () => {
    if (deleteTarget) logDelete("produtos", deleteTarget.id, { nome: deleteTarget.nome });
    confirmDelete((id) => deleteMut.mutateAsync(id));
  };

  const stats = [
    { label: "Total Produtos", value: produtos.length, color: "text-primary" },
    { label: "Em Estoque", value: produtos.filter(p => (p.estoque || 0) > 0).length, color: "text-success" },
    { label: "Estoque Baixo", value: produtos.filter(p => (p.estoque || 0) > 0 && (p.estoque || 0) <= (p.estoque_minimo || 5)).length, color: "text-warning" },
    { label: "Sem Estoque", value: produtos.filter(p => (p.estoque || 0) === 0).length, color: "text-destructive" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary"><Package className="h-5 w-5" /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{pc.title}</h1>
            <p className="text-sm text-muted-foreground">{pc.description}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => {
            const ws = XLSX.utils.json_to_sheet(produtos.map((p: any) => ({
              Nome: p.nome, Código: p.codigo || "", Categoria: p.categoria || "",
              "Preço Custo": p.preco_custo, "Preço Venda": p.preco_venda,
              Estoque: p.estoque, "Estoque Mínimo": p.estoque_minimo,
            })));
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Produtos");
            XLSX.writeFile(wb, `produtos-${new Date().toISOString().slice(0,10)}.xlsx`);
            toast({ title: "Exportado!", description: "Planilha gerada com sucesso." });
          }}><Download className="h-3.5 w-3.5" />Exportar</Button>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setImportOpen(true)}><Upload className="h-3.5 w-3.5" />Importar</Button>
          <Button size="sm" className="gap-1.5" onClick={openNew}><Plus className="h-3.5 w-3.5" />{pc.newButtonLabel}</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(s => (
          <Card key={s.label} className="glass-card"><CardContent className="p-4"><p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">{s.label}</p><p className={`text-2xl font-bold font-mono mt-1 ${s.color}`}>{s.value}</p></CardContent></Card>
        ))}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input placeholder={pc.searchPlaceholder} className="h-8 pl-8 text-sm bg-secondary border-border/50" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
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
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Produto</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">Categoria</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Custo</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Preço Venda</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Estoque</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden sm:table-cell">Situação Estoque</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p => {
                    const st = estoqueStatus(p.estoque || 0, p.estoque_minimo || 5);
                    return (
                      <tr key={p.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-primary font-medium">{p.codigo || "—"}</td>
                        <td className="py-3 px-4 font-medium">{p.nome}</td>
                        <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">{p.categoria || "—"}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-muted-foreground hidden lg:table-cell">R$ {(p.preco_custo || 0).toFixed(2)}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-medium">R$ {(p.preco_venda || 0).toFixed(2)}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="font-mono text-sm font-medium flex items-center justify-center gap-1">
                            {(p.estoque || 0) <= (p.estoque_minimo || 5) && (p.estoque || 0) > 0 && <AlertTriangle className="h-3 w-3 text-warning" />}
                            {p.estoque || 0}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center hidden sm:table-cell"><Badge variant="secondary" className={`text-[10px] ${st.cls}`}>{st.label}</Badge></td>
                        <td className="py-3 px-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => {
                                const params = new URLSearchParams({
                                  produto_id: p.id,
                                  produto_nome: p.nome,
                                  produto_preco: String(p.preco_venda || 0),
                                });
                                navigate(`/vendas?${params.toString()}`);
                              }}>
                                <ShoppingCart className="h-3.5 w-3.5 mr-2" />Nova Venda
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openEdit(p)}><Edit className="h-3.5 w-3.5 mr-2" />Editar</DropdownMenuItem>
                              <DropdownMenuItem className="text-destructive" onClick={() => requestDelete(p)}><Trash2 className="h-3.5 w-3.5 mr-2" />Excluir</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && !isLoading && (
                    <tr><td colSpan={8} className="py-8 text-center text-muted-foreground">Nenhum produto encontrado.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-4 py-3 border-t border-border/50"><p className="text-xs text-muted-foreground">Mostrando {filtered.length} de {produtos.length} produtos</p></div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Produto" : "Novo Produto"}</DialogTitle>
            <DialogDescription>{editing ? "Atualize os dados do produto." : "Cadastre um novo produto."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Nome do produto</Label><Input value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))} required /></div>
              <div className="space-y-2"><Label>Código</Label><Input value={form.codigo} onChange={e => setForm(p => ({ ...p, codigo: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Categoria</Label><Input value={form.categoria} onChange={e => setForm(p => ({ ...p, categoria: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Preço de custo</Label><Input inputMode="decimal" value={form.preco_custo} onChange={e => setForm(p => ({ ...p, preco_custo: e.target.value }))} placeholder="0,00" /></div>
              <div className="space-y-2"><Label>Preço de venda</Label><Input inputMode="decimal" value={form.preco_venda} onChange={e => setForm(p => ({ ...p, preco_venda: e.target.value }))} placeholder="0,00" /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Estoque mínimo</Label><Input inputMode="numeric" value={form.estoque_minimo} onChange={e => setForm(p => ({ ...p, estoque_minimo: e.target.value }))} placeholder="5" /></div>
              {editing && (
                <div className="space-y-2"><Label>Qtd em estoque</Label><Input inputMode="numeric" value={form.estoque} onChange={e => setForm(p => ({ ...p, estoque: e.target.value }))} placeholder="0" /></div>
              )}
            </div>

            {/* Initial stock entry section - only on create */}
            {!editing && (
              <>
                <Separator />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Incluir estoque inicial?</p>
                    <p className="text-xs text-muted-foreground">Registra uma entrada de estoque automaticamente ao cadastrar.</p>
                  </div>
                  <Switch checked={comEstoqueInicial} onCheckedChange={setComEstoqueInicial} />
                </div>

                {comEstoqueInicial && (
                  <div className="space-y-3 p-3 rounded-lg bg-muted/30 border border-border/50">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Quantidade inicial</Label>
                        <Input inputMode="numeric" value={form.estoque} onChange={e => setForm(p => ({ ...p, estoque: e.target.value }))} placeholder="0" required />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Valor total de compra</Label>
                        <Input inputMode="decimal" value={estoqueInicialForm.valor_compra} onChange={e => setEstoqueInicialForm(p => ({ ...p, valor_compra: e.target.value }))} placeholder="0,00" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label>Fornecedor <span className="text-muted-foreground text-xs">(opcional)</span></Label>
                        <Select value={estoqueInicialForm.fornecedor_id} onValueChange={v => setEstoqueInicialForm(p => ({ ...p, fornecedor_id: v }))}>
                          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                          <SelectContent className="z-[200] max-h-60 overflow-y-auto">
                            {fornecedores.map((f: any) => (
                              <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Data da compra</Label>
                        <Input type="date" value={estoqueInicialForm.data_compra} onChange={e => setEstoqueInicialForm(p => ({ ...p, data_compra: e.target.value }))} />
                      </div>
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {parseFloat(estoqueInicialForm.valor_compra) > 0
                        ? "✓ Uma entrada de estoque e uma despesa financeira serão geradas automaticamente."
                        : "Uma entrada de estoque será gerada. Informe o valor para gerar o vínculo financeiro."
                      }
                    </p>
                  </div>
                )}
              </>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={createMut.isPending || updateMut.isPending}>{(createMut.isPending || updateMut.isPending) ? "Salvando..." : "Salvar"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteOpen} onOpenChange={v => { if (!v) cancelDelete(); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {deleteTarget?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Importar Produtos"
        templateFileName="modelo_produtos"
        fields={[
          { key: "nome", label: "Nome", required: true },
          { key: "preco_venda", label: "Preço Venda" },
          { key: "preco_custo", label: "Preço Custo" },
          { key: "estoque", label: "Estoque" },
          { key: "codigo", label: "Código" },
          { key: "categoria", label: "Categoria" },
        ]}
        onImport={async (rows) => {
          const { error } = await supabase.from("produtos").insert(
            rows.map((r) => ({
              nome: r.nome,
              preco_venda: parseFloat(String(r.preco_venda).replace(",", ".")) || 0,
              preco_custo: parseFloat(String(r.preco_custo).replace(",", ".")) || 0,
              estoque: parseInt(r.estoque) || 0,
              codigo: r.codigo || null,
              categoria: r.categoria || null,
              empresa_id: empresaId,
            }))
          );
          if (error) throw error;
          qc.invalidateQueries({ queryKey: ["produtos"] });
          toast({ title: "Produtos importados!", description: `${rows.length} produto(s) adicionado(s).` });
        }}
      />
    </div>
  );
};

export default Produtos;
