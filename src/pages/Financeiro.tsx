import { useState, useMemo, useCallback } from "react";
import {
  DollarSign, Plus, Search, Loader2, TrendingUp, TrendingDown, Wallet,
  Calendar, Filter, CheckCircle2, Clock, Edit, Trash2, MoreHorizontal,
  ArrowUpCircle, ArrowDownCircle, BarChart3, Download, Receipt, X,
  Banknote, QrCode, CreditCard, ArrowRightLeft, FileText,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { useAuditCrud } from "@/hooks/useAuditCrud";

const statusLabels: Record<string, { label: string; cls: string }> = {
  pendente: { label: "Pendente", cls: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  pago: { label: "Pago", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" },
  vencido: { label: "Vencido", cls: "bg-destructive/15 text-destructive" },
  cancelado: { label: "Cancelado", cls: "bg-muted text-muted-foreground" },
};

const origemLabels: Record<string, string> = {
  manual: "Manual",
  estoque: "Entrada de Estoque",
  compra_estoque: "Compra de Estoque",
  entrada_estoque: "Entrada de Estoque",
  venda: "Venda",
  os: "Ordem de Serviço",
  os_faturamento: "Faturamento OS",
  venda_faturamento: "Faturamento Venda",
};

const formasPagamento = [
  { value: "dinheiro", label: "Dinheiro", icon: Banknote },
  { value: "pix", label: "PIX", icon: QrCode },
  { value: "cartao_credito", label: "Cartão de Crédito", icon: CreditCard },
  { value: "cartao_debito", label: "Cartão de Débito", icon: CreditCard },
  { value: "transferencia", label: "Transferência", icon: ArrowRightLeft },
  { value: "boleto", label: "Boleto", icon: FileText },
  { value: "outro", label: "Outro", icon: DollarSign },
];

const categorias = [
  { value: "compra_estoque", label: "Compra de Estoque" },
  { value: "servico_terceirizado", label: "Serviço Terceirizado" },
  { value: "despesa_operacional", label: "Despesa Operacional" },
  { value: "aluguel", label: "Aluguel" },
  { value: "salarios", label: "Salários" },
  { value: "impostos", label: "Impostos" },
  { value: "marketing", label: "Marketing" },
  { value: "venda_produto", label: "Venda de Produto" },
  { value: "servico_prestado", label: "Serviço Prestado" },
  { value: "outros", label: "Outros" },
];

const emptyForm = {
  tipo: "despesa" as string,
  descricao: "",
  valor: "",
  categoria: "outros",
  data: new Date().toISOString().split("T")[0],
  data_vencimento: "",
  forma_pagamento: "",
  status: "pendente",
  fornecedor_id: "",
  cliente_id: "",
  observacoes: "",
};

const Financeiro = () => {
  const [activeTab, setActiveTab] = useState("pagar");
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [periodoInicio, setPeriodoInicio] = useState(() => startOfMonth(new Date()).toISOString().split("T")[0]);
  const [periodoFim, setPeriodoFim] = useState(() => endOfMonth(new Date()).toISOString().split("T")[0]);

  // Advanced filters
  const [filterStatus, setFilterStatus] = useState<string>("todos");
  const [filterCategoria, setFilterCategoria] = useState<string>("todos");
  const [filterFornecedor, setFilterFornecedor] = useState<string>("todos");
  const [filterCliente, setFilterCliente] = useState<string>("todos");
  const [filterDataDe, setFilterDataDe] = useState("");
  const [filterDataAte, setFilterDataAte] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // Payment confirmation dialog
  const [payTarget, setPayTarget] = useState<any>(null);
  const [payForm, setPayForm] = useState({
    forma_pagamento: "pix",
    data_pagamento: new Date().toISOString().split("T")[0],
    observacoes: "",
  });

  const { toast } = useToast();
  const { empresaId } = useAuth();
  const qc = useQueryClient();
  const { logInsert, logUpdate, logDelete, logAction } = useAuditCrud();

  const { data: movimentacoes = [], isLoading } = useQuery({
    queryKey: ["movimentacoes_financeiras", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("movimentacoes_financeiras")
        .select("*, fornecedores:fornecedor_id(nome), clientes:cliente_id(nome)")
        .eq("empresa_id", empresaId!)
        .order("data", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: fornecedores = [] } = useQuery({
    queryKey: ["fornecedores_fin", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase.from("fornecedores").select("id, nome").eq("empresa_id", empresaId!).order("nome");
      if (error) throw error;
      return data;
    },
  });

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes_fin", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("id, nome").eq("empresa_id", empresaId!).order("nome");
      if (error) throw error;
      return data;
    },
  });

  // Mutations
  const saveMut = useMutation({
    mutationFn: async (payload: any) => {
      if (editingId) {
        const { error } = await supabase.from("movimentacoes_financeiras").update(payload).eq("id", editingId);
        if (error) throw error;
        return { id: editingId, isUpdate: true };
      } else {
        const { data, error } = await supabase.from("movimentacoes_financeiras").insert(payload).select("id").single();
        if (error) throw error;
        return { id: data?.id, isUpdate: false };
      }
    },
    onSuccess: (result, payload) => {
      qc.invalidateQueries({ queryKey: ["movimentacoes_financeiras"] });
      if (result?.id) {
        if (result.isUpdate) {
          logUpdate("movimentacoes_financeiras", result.id, {}, payload);
        } else {
          logInsert("movimentacoes_financeiras", result.id, payload);
        }
      }
      setDialogOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      toast({ title: editingId ? "Registro atualizado!" : "Registro criado!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("movimentacoes_financeiras").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ["movimentacoes_financeiras"] });
      logDelete("movimentacoes_financeiras", id);
      setTimeout(() => toast({ title: "Registro excluído!" }), 100);
    },
    onError: (err: any) => {
      setTimeout(() => toast({ title: "Erro ao excluir", description: err.message, variant: "destructive" }), 100);
    },
  });

  const markPaidMut = useMutation({
    mutationFn: async (params: { id: string; forma_pagamento: string; data_pagamento: string }) => {
      const { error } = await supabase.from("movimentacoes_financeiras")
        .update({
          status: "pago",
          forma_pagamento: params.forma_pagamento,
          data_pagamento: params.data_pagamento,
        } as any)
        .eq("id", params.id);
      if (error) throw error;
    },
    onSuccess: (_, params) => {
      qc.invalidateQueries({ queryKey: ["movimentacoes_financeiras"] });
      logAction("PAGAMENTO", "movimentacoes_financeiras", params.id, { forma_pagamento: params.forma_pagamento, data_pagamento: params.data_pagamento });
      setPayTarget(null);
      setPayForm({ forma_pagamento: "pix", data_pagamento: new Date().toISOString().split("T")[0], observacoes: "" });
      toast({ title: "Pagamento confirmado!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empresaId) return;
    saveMut.mutate({
      empresa_id: empresaId,
      tipo: form.tipo,
      descricao: form.descricao,
      valor: parseFloat(form.valor) || 0,
      categoria: form.categoria,
      data: form.data,
      data_vencimento: form.data_vencimento || null,
      forma_pagamento: form.forma_pagamento || null,
      status: form.status,
      origem: "manual",
      fornecedor_id: form.fornecedor_id || null,
      cliente_id: form.cliente_id || null,
    });
  };

  const handleConfirmPayment = () => {
    if (!payTarget) return;
    markPaidMut.mutate({
      id: payTarget.id,
      forma_pagamento: payForm.forma_pagamento,
      data_pagamento: payForm.data_pagamento,
    });
  };

  const openEdit = (mov: any) => {
    setEditingId(mov.id);
    setForm({
      tipo: mov.tipo,
      descricao: mov.descricao || "",
      valor: String(mov.valor || 0),
      categoria: mov.categoria || "outros",
      data: mov.data ? new Date(mov.data).toISOString().split("T")[0] : "",
      data_vencimento: mov.data_vencimento ? new Date(mov.data_vencimento).toISOString().split("T")[0] : "",
      forma_pagamento: mov.forma_pagamento || "",
      status: mov.status || "pendente",
      fornecedor_id: mov.fornecedor_id || "",
      cliente_id: mov.cliente_id || "",
      observacoes: "",
    });
    setDialogOpen(true);
  };

  const openNew = (tipo: string) => {
    setEditingId(null);
    setForm({ ...emptyForm, tipo });
    setDialogOpen(true);
  };

  // Filter data
  const contasPagar = movimentacoes.filter((m: any) => m.tipo === "despesa");
  const contasReceber = movimentacoes.filter((m: any) => m.tipo === "receita");

  const applyAdvancedFilters = (items: any[], tipo: string) => {
    return items.filter((m: any) => {
      // Search
      const term = searchTerm.toLowerCase();
      const matchSearch = !term ||
        (m.descricao || "").toLowerCase().includes(term) ||
        (m.fornecedores?.nome || "").toLowerCase().includes(term) ||
        (m.clientes?.nome || "").toLowerCase().includes(term) ||
        (m.categoria || "").toLowerCase().includes(term);
      if (!matchSearch) return false;

      // Status filter
      if (filterStatus !== "todos" && m.status !== filterStatus) return false;

      // Categoria filter
      if (filterCategoria !== "todos" && m.categoria !== filterCategoria) return false;

      // Fornecedor filter (for despesas)
      if (tipo === "despesa" && filterFornecedor !== "todos" && m.fornecedor_id !== filterFornecedor) return false;

      // Cliente filter (for receitas)
      if (tipo === "receita" && filterCliente !== "todos" && m.cliente_id !== filterCliente) return false;

      // Date range filter
      if (filterDataDe) {
        const d = new Date(m.data);
        if (d < new Date(filterDataDe)) return false;
      }
      if (filterDataAte) {
        const d = new Date(m.data);
        if (d > new Date(filterDataAte + "T23:59:59")) return false;
      }

      return true;
    });
  };

  const filterByPeriod = (items: any[]) =>
    items.filter((m: any) => {
      const d = new Date(m.data);
      return d >= new Date(periodoInicio) && d <= new Date(periodoFim + "T23:59:59");
    });

  const hasActiveFilters = filterStatus !== "todos" || filterCategoria !== "todos" ||
    filterFornecedor !== "todos" || filterCliente !== "todos" || !!filterDataDe || !!filterDataAte;

  const clearFilters = () => {
    setFilterStatus("todos");
    setFilterCategoria("todos");
    setFilterFornecedor("todos");
    setFilterCliente("todos");
    setFilterDataDe("");
    setFilterDataAte("");
  };

  // Totals
  const totalDespesas = contasPagar.reduce((s: number, m: any) => s + Number(m.valor || 0), 0);
  const totalReceitas = contasReceber.reduce((s: number, m: any) => s + Number(m.valor || 0), 0);
  const totalPendentePagar = contasPagar.filter((m: any) => m.status === "pendente").reduce((s: number, m: any) => s + Number(m.valor || 0), 0);
  const totalPendenteReceber = contasReceber.filter((m: any) => m.status === "pendente").reduce((s: number, m: any) => s + Number(m.valor || 0), 0);
  const saldo = totalReceitas - totalDespesas;

  // Chart data
  const chartData = useMemo(() => {
    const filtered = filterByPeriod(movimentacoes);
    const grouped: Record<string, { receitas: number; despesas: number }> = {};
    filtered.forEach((m: any) => {
      const key = format(new Date(m.data), "dd/MM", { locale: ptBR });
      if (!grouped[key]) grouped[key] = { receitas: 0, despesas: 0 };
      if (m.tipo === "receita") grouped[key].receitas += Number(m.valor || 0);
      else grouped[key].despesas += Number(m.valor || 0);
    });
    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dia, vals]) => ({ dia, ...vals, saldo: vals.receitas - vals.despesas }));
  }, [movimentacoes, periodoInicio, periodoFim]);

  const periodReceitas = filterByPeriod(contasReceber).reduce((s: number, m: any) => s + Number(m.valor || 0), 0);
  const periodDespesas = filterByPeriod(contasPagar).reduce((s: number, m: any) => s + Number(m.valor || 0), 0);

  // Export
  const exportToXlsx = (items: any[], tipo: string) => {
    const rows = items.map((m: any) => ({
      Data: format(new Date(m.data), "dd/MM/yyyy"),
      Descrição: m.descricao || "",
      [tipo === "despesa" ? "Fornecedor" : "Cliente"]: tipo === "despesa" ? (m.fornecedores?.nome || "") : (m.clientes?.nome || ""),
      Categoria: categorias.find(c => c.value === m.categoria)?.label || m.categoria || "",
      Origem: origemLabels[m.origem || m.referencia_tipo || "manual"] || m.origem || "",
      Valor: Number(m.valor || 0).toFixed(2),
      Status: statusLabels[m.status]?.label || m.status || "",
      "Forma Pagamento": formasPagamento.find(f => f.value === m.forma_pagamento)?.label || m.forma_pagamento || "",
      Vencimento: m.data_vencimento ? format(new Date(m.data_vencimento), "dd/MM/yyyy") : "",
      "Data Pagamento": m.data_pagamento ? format(new Date(m.data_pagamento), "dd/MM/yyyy") : "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, tipo === "despesa" ? "Contas a Pagar" : "Contas a Receber");
    XLSX.writeFile(wb, `financeiro-${tipo === "despesa" ? "pagar" : "receber"}-${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast({ title: "Exportado!", description: "Planilha gerada com sucesso." });
  };

  const renderFilters = (tipo: string) => (
    <div className={`overflow-hidden transition-all duration-300 ${showFilters ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}`}>
      <Card className="glass-card mt-3">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Filtros Avançados</h3>
            {hasActiveFilters && (
              <Button size="sm" variant="ghost" className="h-6 text-xs gap-1 text-destructive" onClick={clearFilters}>
                <X className="h-3 w-3" />Limpar filtros
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="pago">Pago</SelectItem>
                  <SelectItem value="vencido">Vencido</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Categoria</Label>
              <Select value={filterCategoria} onValueChange={setFilterCategoria}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todas</SelectItem>
                  {categorias.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {tipo === "despesa" ? (
              <div className="space-y-1">
                <Label className="text-xs">Fornecedor</Label>
                <Select value={filterFornecedor} onValueChange={setFilterFornecedor}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    {fornecedores.map((f: any) => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1">
                <Label className="text-xs">Cliente</Label>
                <Select value={filterCliente} onValueChange={setFilterCliente}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    {clientes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1">
              <Label className="text-xs">De</Label>
              <Input type="date" className="h-8 text-xs" value={filterDataDe} onChange={e => setFilterDataDe(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Até</Label>
              <Input type="date" className="h-8 text-xs" value={filterDataAte} onChange={e => setFilterDataAte(e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderTable = (items: any[], tipo: string) => {
    const filtered = applyAdvancedFilters(items, tipo);
    return (
      <Card className="glass-card">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <DollarSign className="h-10 w-10 mb-3 opacity-30" />
              <p className="font-medium">Nenhum registro encontrado.</p>
              {hasActiveFilters && <p className="text-xs mt-1">Tente ajustar os filtros.</p>}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Data</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Descrição</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">
                      {tipo === "despesa" ? "Fornecedor" : "Cliente"}
                    </th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Categoria</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden xl:table-cell">Origem</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Vencimento</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Valor</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Status</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase w-10"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m: any) => {
                    const st = statusLabels[m.status] || statusLabels.pendente;
                    const origemKey = m.origem || m.referencia_tipo || m.categoria || "manual";
                    const isOverdue = m.status === "pendente" && m.data_vencimento && new Date(m.data_vencimento) < new Date();
                    return (
                      <tr key={m.id} className={`border-b border-border/30 hover:bg-muted/30 transition-colors ${isOverdue ? "bg-destructive/5" : ""}`}>
                        <td className="py-3 px-4 text-xs font-mono">{format(new Date(m.data), "dd/MM/yyyy")}</td>
                        <td className="py-3 px-4 font-medium max-w-[200px] truncate">{m.descricao || "—"}</td>
                        <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">
                          {tipo === "despesa" ? (m.fornecedores?.nome || "—") : (m.clientes?.nome || "—")}
                        </td>
                        <td className="py-3 px-4 text-xs text-muted-foreground hidden lg:table-cell">
                          {categorias.find(c => c.value === m.categoria)?.label || m.categoria || "—"}
                        </td>
                        <td className="py-3 px-4 text-xs text-muted-foreground hidden xl:table-cell">
                          <Badge variant="outline" className="text-[10px] font-normal">
                            {origemLabels[origemKey] || origemKey}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-center text-xs font-mono hidden lg:table-cell">
                          {m.data_vencimento ? (
                            <span className={isOverdue ? "text-destructive font-semibold" : ""}>
                              {format(new Date(m.data_vencimento), "dd/MM/yyyy")}
                            </span>
                          ) : "—"}
                        </td>
                        <td className={`py-3 px-4 text-right font-mono font-semibold ${tipo === "despesa" ? "text-destructive" : "text-emerald-600"}`}>
                          R$ {Number(m.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge className={`text-[10px] ${isOverdue && m.status === "pendente" ? statusLabels.vencido.cls : st.cls}`}>
                            {isOverdue && m.status === "pendente" ? "Vencido" : st.label}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <MoreHorizontal className="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {m.status === "pendente" && (
                                <DropdownMenuItem onClick={() => { setPayTarget(m); setPayForm({ forma_pagamento: m.forma_pagamento || "pix", data_pagamento: new Date().toISOString().split("T")[0], observacoes: "" }); }}>
                                  <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-600" />Confirmar pagamento
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => openEdit(m)}>
                                <Edit className="h-3.5 w-3.5 mr-2" />Editar
                              </DropdownMenuItem>
                              {(m.origem === "manual" || !m.origem) && (
                                <DropdownMenuItem onClick={() => {
                                  const id = m.id;
                                  requestAnimationFrame(() => {
                                    requestAnimationFrame(() => {
                                      setDeleteTarget(id);
                                    });
                                  });
                                }} className="text-destructive">
                                  <Trash2 className="h-3.5 w-3.5 mr-2" />Excluir
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {/* Table footer with count */}
              <div className="px-4 py-2 border-t border-border/30 flex items-center justify-between text-xs text-muted-foreground">
                <span>{filtered.length} registro(s)</span>
                <span className="font-mono font-semibold">
                  Total: R$ {filtered.reduce((s: number, m: any) => s + Number(m.valor || 0), 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary"><DollarSign className="h-5 w-5" /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Financeiro</h1>
            <p className="text-sm text-muted-foreground">Contas a pagar, receber e fluxo de caixa</p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="glass-card"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <ArrowDownCircle className="h-3.5 w-3.5 text-destructive" />
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Total Despesas</p>
          </div>
          <p className="text-xl font-bold font-mono text-destructive">R$ {totalDespesas.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <ArrowUpCircle className="h-3.5 w-3.5 text-emerald-600" />
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Total Receitas</p>
          </div>
          <p className="text-xl font-bold font-mono text-emerald-600">R$ {totalReceitas.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Wallet className="h-3.5 w-3.5 text-primary" />
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Saldo</p>
          </div>
          <p className={`text-xl font-bold font-mono ${saldo >= 0 ? "text-emerald-600" : "text-destructive"}`}>R$ {saldo.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="h-3.5 w-3.5 text-amber-500" />
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Pend. Pagar</p>
          </div>
          <p className="text-xl font-bold font-mono text-amber-600">R$ {totalPendentePagar.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="h-3.5 w-3.5 text-blue-500" />
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Pend. Receber</p>
          </div>
          <p className="text-xl font-bold font-mono text-blue-600">R$ {totalPendenteReceber.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
        </CardContent></Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pagar" className="gap-1.5 text-xs">
            <ArrowDownCircle className="h-3.5 w-3.5" />Contas a Pagar
          </TabsTrigger>
          <TabsTrigger value="receber" className="gap-1.5 text-xs">
            <ArrowUpCircle className="h-3.5 w-3.5" />Contas a Receber
          </TabsTrigger>
          <TabsTrigger value="fluxo" className="gap-1.5 text-xs">
            <BarChart3 className="h-3.5 w-3.5" />Fluxo de Caixa
          </TabsTrigger>
        </TabsList>

        {/* Contas a Pagar */}
        <TabsContent value="pagar" className="space-y-3 mt-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative max-w-sm flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="Buscar despesa..." className="h-8 pl-8 text-sm bg-secondary border-border/50" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <Button size="sm" variant={showFilters ? "secondary" : "outline"} className="gap-1.5 h-8" onClick={() => setShowFilters(!showFilters)}>
                <Filter className="h-3.5 w-3.5" />Filtros
                {hasActiveFilters && <Badge className="h-4 w-4 p-0 flex items-center justify-center text-[9px] bg-primary text-primary-foreground rounded-full ml-1">!</Badge>}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" className="gap-1.5 h-8" onClick={() => exportToXlsx(applyAdvancedFilters(contasPagar, "despesa"), "despesa")}>
                <Download className="h-3.5 w-3.5" />Exportar
              </Button>
              <Button size="sm" className="gap-1.5 h-8" onClick={() => openNew("despesa")}>
                <Plus className="h-3.5 w-3.5" />Nova Despesa
              </Button>
            </div>
          </div>
          {renderFilters("despesa")}
          {renderTable(contasPagar, "despesa")}
        </TabsContent>

        {/* Contas a Receber */}
        <TabsContent value="receber" className="space-y-3 mt-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative max-w-sm flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="Buscar receita..." className="h-8 pl-8 text-sm bg-secondary border-border/50" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <Button size="sm" variant={showFilters ? "secondary" : "outline"} className="gap-1.5 h-8" onClick={() => setShowFilters(!showFilters)}>
                <Filter className="h-3.5 w-3.5" />Filtros
                {hasActiveFilters && <Badge className="h-4 w-4 p-0 flex items-center justify-center text-[9px] bg-primary text-primary-foreground rounded-full ml-1">!</Badge>}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" className="gap-1.5 h-8" onClick={() => exportToXlsx(applyAdvancedFilters(contasReceber, "receita"), "receita")}>
                <Download className="h-3.5 w-3.5" />Exportar
              </Button>
              <Button size="sm" className="gap-1.5 h-8" onClick={() => openNew("receita")}>
                <Plus className="h-3.5 w-3.5" />Nova Receita
              </Button>
            </div>
          </div>
          {renderFilters("receita")}
          {renderTable(contasReceber, "receita")}
        </TabsContent>

        {/* Fluxo de Caixa */}
        <TabsContent value="fluxo" className="space-y-4 mt-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Label className="text-xs">De:</Label>
              <Input type="date" className="h-8 text-sm w-36" value={periodoInicio} onChange={e => setPeriodoInicio(e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs">Até:</Label>
              <Input type="date" className="h-8 text-sm w-36" value={periodoFim} onChange={e => setPeriodoFim(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Card className="glass-card"><CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Receitas (período)</p>
              <p className="text-xl font-bold font-mono text-emerald-600 mt-1">R$ {periodReceitas.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
            </CardContent></Card>
            <Card className="glass-card"><CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Despesas (período)</p>
              <p className="text-xl font-bold font-mono text-destructive mt-1">R$ {periodDespesas.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
            </CardContent></Card>
            <Card className="glass-card"><CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Saldo (período)</p>
              <p className={`text-xl font-bold font-mono mt-1 ${periodReceitas - periodDespesas >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                R$ {(periodReceitas - periodDespesas).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </p>
            </CardContent></Card>
          </div>

          <Card className="glass-card">
            <CardContent className="p-4">
              <h3 className="text-sm font-semibold mb-4">Fluxo de Caixa por Dia</h3>
              {chartData.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground">
                  <p>Nenhuma movimentação no período selecionado.</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="dia" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R$${v}`} />
                    <Tooltip formatter={(v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`} />
                    <Legend />
                    <Bar dataKey="receitas" name="Receitas" fill="hsl(142, 71%, 45%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="despesas" name="Despesas" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={v => { if (!v) { setEditingId(null); setForm(emptyForm); } setDialogOpen(v); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Editar Registro" : form.tipo === "despesa" ? "Nova Despesa" : "Nova Receita"}</DialogTitle>
            <DialogDescription>
              {form.tipo === "despesa" ? "Registre uma conta a pagar." : "Registre uma conta a receber."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Descrição *</Label>
                <Input placeholder="Ex: Compra de peças" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label>Valor *</Label>
                <Input type="number" step="0.01" placeholder="0.00" value={form.valor} onChange={e => setForm(f => ({ ...f, valor: e.target.value }))} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Data</Label>
                <Input type="date" value={form.data} onChange={e => setForm(f => ({ ...f, data: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Vencimento</Label>
                <Input type="date" value={form.data_vencimento} onChange={e => setForm(f => ({ ...f, data_vencimento: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select value={form.categoria} onValueChange={v => setForm(f => ({ ...f, categoria: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {categorias.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Forma de Pagamento</Label>
                <Select value={form.forma_pagamento} onValueChange={v => setForm(f => ({ ...f, forma_pagamento: v }))}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    {formasPagamento.map(f => (
                      <SelectItem key={f.value} value={f.value}>
                        <span className="flex items-center gap-2"><f.icon className="h-3.5 w-3.5" />{f.label}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pendente">Pendente</SelectItem>
                    <SelectItem value="pago">Pago</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {form.tipo === "despesa" ? (
                <div className="space-y-2">
                  <Label>Fornecedor</Label>
                  <Select value={form.fornecedor_id} onValueChange={v => setForm(f => ({ ...f, fornecedor_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                    <SelectContent>
                      {fornecedores.map((f: any) => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Cliente</Label>
                  <Select value={form.cliente_id} onValueChange={v => setForm(f => ({ ...f, cliente_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Opcional" /></SelectTrigger>
                    <SelectContent>
                      {clientes.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saveMut.isPending}>
                {saveMut.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                {editingId ? "Salvar" : "Criar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Payment Confirmation Dialog */}
      <Dialog open={!!payTarget} onOpenChange={v => { if (!v) setPayTarget(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" />
              Confirmar Pagamento
            </DialogTitle>
            <DialogDescription>
              Informe os dados do pagamento para registrar a quitação.
            </DialogDescription>
          </DialogHeader>

          {payTarget && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Descrição</span>
                  <span className="font-medium max-w-[200px] truncate">{payTarget.descricao}</span>
                </div>
                {payTarget.fornecedores?.nome && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Fornecedor</span>
                    <span className="font-medium">{payTarget.fornecedores.nome}</span>
                  </div>
                )}
                {payTarget.clientes?.nome && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Cliente</span>
                    <span className="font-medium">{payTarget.clientes.nome}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between">
                  <span className="font-bold">Valor</span>
                  <span className="text-lg font-bold font-mono text-primary">
                    R$ {Number(payTarget.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Payment fields */}
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label>Forma de Pagamento *</Label>
                  <Select value={payForm.forma_pagamento} onValueChange={v => setPayForm(f => ({ ...f, forma_pagamento: v }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {formasPagamento.map(f => (
                        <SelectItem key={f.value} value={f.value}>
                          <span className="flex items-center gap-2">
                            <f.icon className="h-3.5 w-3.5" />
                            {f.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Data do Pagamento *</Label>
                  <Input type="date" value={payForm.data_pagamento} onChange={e => setPayForm(f => ({ ...f, data_pagamento: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Observações</Label>
                  <Textarea placeholder="Informações adicionais sobre o pagamento..." rows={2} value={payForm.observacoes} onChange={e => setPayForm(f => ({ ...f, observacoes: e.target.value }))} />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setPayTarget(null)} disabled={markPaidMut.isPending}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmPayment} disabled={!payForm.forma_pagamento || markPaidMut.isPending} className="gap-1.5">
              {markPaidMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Confirmar Pagamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir registro?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              if (deleteTarget) {
                const id = deleteTarget;
                setDeleteTarget(null);
                requestAnimationFrame(() => {
                  requestAnimationFrame(() => {
                    deleteMut.mutate(id);
                  });
                });
              }
            }} className="bg-destructive text-destructive-foreground">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Financeiro;
