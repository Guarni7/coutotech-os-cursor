import { useState, useRef } from "react";
import { PackagePlus, Plus, Search, Loader2, Calendar, FileText, Truck, Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import * as XLSX from "xlsx";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";

const EntradasEstoque = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [novoProdutoOpen, setNovoProdutoOpen] = useState(false);
  const [novoFornecedorOpen, setNovoFornecedorOpen] = useState(false);
  const [novoProdutoForm, setNovoProdutoForm] = useState({ nome: "", codigo: "", preco_venda: "" });
  const [novoFornecedorForm, setNovoFornecedorForm] = useState({ nome: "", telefone: "", email: "" });
  const [form, setForm] = useState({
    produto_id: "", fornecedor_id: "", quantidade: "", valor_compra: "",
    data_compra: new Date().toISOString().split("T")[0], numero_nota: "", observacoes: "",
  });
  const { toast } = useToast();
  const { empresaId } = useAuth();
  const qc = useQueryClient();
  const importRef = useRef<HTMLInputElement>(null);
  const { page } = useTipoEmpresaConfig();
  const pc = page("entradas_estoque");

  const { data: entradas = [], isLoading } = useQuery({
    queryKey: ["entradas_estoque", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entradas_estoque")
        .select("*, produtos:produto_id(nome, codigo), fornecedores:fornecedor_id(nome)")
        .eq("empresa_id", empresaId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: produtos = [] } = useQuery({
    queryKey: ["produtos", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase.from("produtos").select("id, nome, codigo, estoque").eq("empresa_id", empresaId!).order("nome");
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

  const criarProdutoMut = useMutation({
    mutationFn: async (p: any) => {
      const { data, error } = await supabase.from("produtos").insert({ ...p, empresa_id: empresaId }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["produtos"] });
      setForm(f => ({ ...f, produto_id: data.id }));
      setNovoProdutoOpen(false);
      setNovoProdutoForm({ nome: "", codigo: "", preco_venda: "" });
      toast({ title: "Produto cadastrado!", description: "Selecione-o no campo acima." });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const criarFornecedorMut = useMutation({
    mutationFn: async (f: any) => {
      const { data, error } = await supabase.from("fornecedores").insert({ ...f, empresa_id: empresaId }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["fornecedores"] });
      setForm(f => ({ ...f, fornecedor_id: (data as any).id }));
      setNovoFornecedorOpen(false);
      setNovoFornecedorForm({ nome: "", telefone: "", email: "" });
      toast({ title: "Fornecedor cadastrado!", description: "Selecione-o no campo acima." });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const createMut = useMutation({
    mutationFn: async (payload: any) => {
      // 1. Insert stock entry
      const { data: entrada, error } = await supabase.from("entradas_estoque").insert(payload).select().single();
      if (error) throw error;

      // 2. Update product stock - fetch current stock first
      const { data: prodAtual } = await supabase.from("produtos").select("estoque").eq("id", payload.produto_id).single();
      const estoqueAtual = prodAtual?.estoque || 0;
      const { error: upErr } = await supabase.from("produtos")
        .update({ estoque: estoqueAtual + payload.quantidade, preco_custo: payload.valor_compra / payload.quantidade })
        .eq("id", payload.produto_id);
      if (upErr) throw upErr;

      // 3. Create financial transaction (expense)
      const prodNome = produtos.find(p => p.id === payload.produto_id)?.nome || "Produto";
      const fornNome = fornecedores.find((f: any) => f.id === payload.fornecedor_id)?.nome || "";
      const { error: movErr } = await supabase.from("movimentacoes_financeiras").insert({
        empresa_id: empresaId,
        tipo: "despesa",
        categoria: "compra_estoque",
        descricao: `Compra: ${payload.quantidade}x ${prodNome}${fornNome ? ` - ${fornNome}` : ""}`,
        valor: payload.valor_compra,
        data: payload.data_compra,
        referencia_tipo: "entrada_estoque",
        referencia_id: (entrada as any).id,
        fornecedor_id: payload.fornecedor_id || null,
        origem: "estoque",
        status: "pendente",
      } as any);
      if (movErr) console.error("Erro ao criar movimentação:", movErr);

      return entrada;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entradas_estoque"] });
      qc.invalidateQueries({ queryKey: ["produtos"] });
      qc.invalidateQueries({ queryKey: ["movimentacoes"] });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresaId) {
      toast({ title: "Erro", description: "Empresa não identificada. Faça login novamente.", variant: "destructive" });
      return;
    }
    if (!form.produto_id || !form.fornecedor_id) {
      toast({ title: "Campos obrigatórios", description: "Selecione o produto e o fornecedor.", variant: "destructive" });
      return;
    }
    try {
      await createMut.mutateAsync({
        empresa_id: empresaId,
        produto_id: form.produto_id,
        fornecedor_id: form.fornecedor_id,
        quantidade: parseInt(form.quantidade) || 1,
        valor_compra: parseFloat(form.valor_compra) || 0,
        data_compra: form.data_compra,
        numero_nota: form.numero_nota || null,
        observacoes: form.observacoes || null,
      });
      toast({ title: "Entrada registrada!", description: "Estoque atualizado e despesa gerada." });
      setDialogOpen(false);
      setForm({ produto_id: "", fornecedor_id: "", quantidade: "", valor_compra: "", data_compra: new Date().toISOString().split("T")[0], numero_nota: "", observacoes: "" });
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const filtered = entradas.filter((e: any) => {
    const term = searchTerm.toLowerCase();
    return !term ||
      (e.produtos?.nome || "").toLowerCase().includes(term) ||
      (e.fornecedores?.nome || "").toLowerCase().includes(term) ||
      (e.numero_nota || "").toLowerCase().includes(term);
  });

  const totalCompras = entradas.reduce((s: number, e: any) => s + (Number(e.valor_compra) || 0), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary"><PackagePlus className="h-5 w-5" /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{pc.title}</h1>
            <p className="text-sm text-muted-foreground">{pc.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => {
            const ws = XLSX.utils.json_to_sheet(entradas.map((e: any) => ({
              Data: new Date(e.data_compra).toLocaleDateString("pt-BR"),
              Produto: e.produtos?.nome || "",
              Fornecedor: e.fornecedores?.nome || "",
              Quantidade: e.quantidade,
              "Valor Compra": Number(e.valor_compra).toFixed(2),
              "Nota Fiscal": e.numero_nota || "",
              Observações: e.observacoes || "",
            })));
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Entradas");
            XLSX.writeFile(wb, `entradas-estoque-${new Date().toISOString().slice(0,10)}.xlsx`);
            toast({ title: "Exportado!", description: "Planilha gerada com sucesso." });
          }}>
            <Download className="h-3.5 w-3.5" />Exportar
          </Button>
          <input ref={importRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={async (ev) => {
            const file = ev.target.files?.[0];
            if (!file || !empresaId) return;
            try {
              const ab = await file.arrayBuffer();
              const wb = XLSX.read(ab);
              const ws = wb.Sheets[wb.SheetNames[0]];
              const rows = XLSX.utils.sheet_to_json<any>(ws);
              let imported = 0;
              for (const row of rows) {
                const prodNome = (row["Produto"] || row["produto"] || "").toString().trim().toLowerCase();
                const fornNome = (row["Fornecedor"] || row["fornecedor"] || "").toString().trim().toLowerCase();
                const prod = produtos.find(p => p.nome.toLowerCase() === prodNome);
                const forn = fornecedores.find((f: any) => f.nome.toLowerCase() === fornNome);
                if (!prod || !forn) continue;
                const qty = parseInt(row["Quantidade"] || row["quantidade"]) || 1;
                const val = parseFloat(String(row["Valor Compra"] || row["valor_compra"] || "0").replace(",", ".")) || 0;
                const dt = row["Data"] || row["data"] || new Date().toISOString().split("T")[0];
                await createMut.mutateAsync({
                  empresa_id: empresaId,
                  produto_id: prod.id,
                  fornecedor_id: forn.id,
                  quantidade: qty,
                  valor_compra: val,
                  data_compra: typeof dt === "string" && dt.includes("/")
                    ? dt.split("/").reverse().join("-")
                    : dt,
                  numero_nota: (row["Nota Fiscal"] || row["numero_nota"] || null),
                  observacoes: (row["Observações"] || row["observacoes"] || null),
                });
                imported++;
              }
              toast({ title: "Importação concluída", description: `${imported} entrada(s) importada(s) de ${rows.length} linha(s).` });
            } catch (err: any) {
              toast({ title: "Erro na importação", description: err.message, variant: "destructive" });
            }
            if (importRef.current) importRef.current.value = "";
          }} />
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => importRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" />Importar
          </Button>
          <Button size="sm" className="gap-1.5" onClick={() => setDialogOpen(true)}><Plus className="h-3.5 w-3.5" />Nova Entrada</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <Card className="glass-card"><CardContent className="p-4"><p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Total Entradas</p><p className="text-2xl font-bold font-mono mt-1 text-primary">{entradas.length}</p></CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4"><p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Total em Compras</p><p className="text-2xl font-bold font-mono mt-1 text-destructive">R$ {totalCompras.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p></CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4"><p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Fornecedores</p><p className="text-2xl font-bold font-mono mt-1 text-info">{fornecedores.length}</p></CardContent></Card>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input placeholder="Buscar entrada..." className="h-8 pl-8 text-sm bg-secondary border-border/50" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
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
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Data</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Produto</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">Fornecedor</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Qtd</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Valor Compra</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Nota Fiscal</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e: any) => (
                    <tr key={e.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 text-xs font-mono">{new Date(e.data_compra).toLocaleDateString("pt-BR")}</td>
                      <td className="py-3 px-4 font-medium">{e.produtos?.nome || "—"}</td>
                      <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">{e.fornecedores?.nome || "—"}</td>
                      <td className="py-3 px-4 text-center font-mono">{e.quantidade}</td>
                      <td className="py-3 px-4 text-right font-mono text-destructive">R$ {Number(e.valor_compra).toFixed(2)}</td>
                      <td className="py-3 px-4 text-xs text-muted-foreground hidden lg:table-cell">{e.numero_nota || "—"}</td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !isLoading && (
                    <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">Nenhuma entrada encontrada.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Nova Entrada de Estoque</DialogTitle>
            <DialogDescription>Registre a compra de produto com fornecedor.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Produto *</Label>
                <Button type="button" size="sm" variant="ghost" className="h-6 text-xs gap-1 text-primary" onClick={() => setNovoProdutoOpen(true)}>
                  <Plus className="h-3 w-3" /> Novo Produto
                </Button>
              </div>
              <Select value={form.produto_id} onValueChange={v => setForm(p => ({ ...p, produto_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione o produto" /></SelectTrigger>
                <SelectContent className="z-[200] max-h-60 overflow-y-auto">
                  {produtos.length === 0 ? (
                    <div className="py-4 text-center text-sm text-muted-foreground">Nenhum produto cadastrado.</div>
                  ) : (
                    produtos.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.codigo ? `${p.codigo} - ` : ""}{p.nome}</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Fornecedor *</Label>
                <Button type="button" size="sm" variant="ghost" className="h-6 text-xs gap-1 text-primary" onClick={() => setNovoFornecedorOpen(true)}>
                  <Plus className="h-3 w-3" /> Novo Fornecedor
                </Button>
              </div>
              <Select value={form.fornecedor_id} onValueChange={v => setForm(p => ({ ...p, fornecedor_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione o fornecedor" /></SelectTrigger>
                <SelectContent className="z-[200] max-h-60 overflow-y-auto">
                  {fornecedores.length === 0 ? (
                    <div className="py-4 text-center text-sm text-muted-foreground">Nenhum fornecedor cadastrado.</div>
                  ) : (
                    fornecedores.map((f: any) => (
                      <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Quantidade *</Label><Input type="number" min="1" value={form.quantidade} onChange={e => setForm(p => ({ ...p, quantidade: e.target.value }))} required /></div>
              <div className="space-y-2"><Label>Valor total da compra *</Label><Input inputMode="decimal" value={form.valor_compra} onChange={e => setForm(p => ({ ...p, valor_compra: e.target.value }))} placeholder="0,00" required /></div>
              <div className="space-y-2"><Label>Data da compra *</Label><Input type="date" value={form.data_compra} onChange={e => setForm(p => ({ ...p, data_compra: e.target.value }))} required /></div>
            </div>
            <div className="space-y-2"><Label>Nº Nota Fiscal (opcional)</Label><Input value={form.numero_nota} onChange={e => setForm(p => ({ ...p, numero_nota: e.target.value }))} placeholder="NF-001" /></div>
            <div className="space-y-2"><Label>Observações (opcional)</Label><Textarea value={form.observacoes} onChange={e => setForm(p => ({ ...p, observacoes: e.target.value }))} rows={2} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={createMut.isPending}>{createMut.isPending ? "Salvando..." : "Registrar Entrada"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick-add Produto */}
      <Dialog open={novoProdutoOpen} onOpenChange={setNovoProdutoOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Cadastro Rápido de Produto</DialogTitle>
            <DialogDescription>Cadastre um novo produto sem sair desta tela.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); if (!novoProdutoForm.nome.trim()) return; criarProdutoMut.mutate({ nome: novoProdutoForm.nome.trim(), codigo: novoProdutoForm.codigo.trim() || null, preco_venda: parseFloat(novoProdutoForm.preco_venda) || 0 }); }} className="space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={novoProdutoForm.nome} onChange={e => setNovoProdutoForm(p => ({ ...p, nome: e.target.value }))} placeholder="Nome do produto" autoFocus required /></div>
            <div className="space-y-1.5"><Label>Código</Label><Input value={novoProdutoForm.codigo} onChange={e => setNovoProdutoForm(p => ({ ...p, codigo: e.target.value }))} placeholder="PRD-001" /></div>
            <div className="space-y-1.5"><Label>Preço de Venda</Label><Input inputMode="decimal" value={novoProdutoForm.preco_venda} onChange={e => setNovoProdutoForm(p => ({ ...p, preco_venda: e.target.value }))} placeholder="0,00" /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNovoProdutoOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={criarProdutoMut.isPending}>{criarProdutoMut.isPending ? "Salvando..." : "Cadastrar"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick-add Fornecedor */}
      <Dialog open={novoFornecedorOpen} onOpenChange={setNovoFornecedorOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Cadastro Rápido de Fornecedor</DialogTitle>
            <DialogDescription>Cadastre um novo fornecedor sem sair desta tela.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); if (!novoFornecedorForm.nome.trim()) return; criarFornecedorMut.mutate({ nome: novoFornecedorForm.nome.trim(), telefone: novoFornecedorForm.telefone.trim() || null, email: novoFornecedorForm.email.trim() || null }); }} className="space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={novoFornecedorForm.nome} onChange={e => setNovoFornecedorForm(p => ({ ...p, nome: e.target.value }))} placeholder="Nome do fornecedor" autoFocus required /></div>
            <div className="space-y-1.5"><Label>Telefone</Label><Input value={novoFornecedorForm.telefone} onChange={e => setNovoFornecedorForm(p => ({ ...p, telefone: e.target.value }))} placeholder="(00) 00000-0000" /></div>
            <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={novoFornecedorForm.email} onChange={e => setNovoFornecedorForm(p => ({ ...p, email: e.target.value }))} placeholder="email@exemplo.com" /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNovoFornecedorOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={criarFornecedorMut.isPending}>{criarFornecedorMut.isPending ? "Salvando..." : "Cadastrar"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EntradasEstoque;
