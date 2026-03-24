import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Users, Plus, Search, Phone, Mail, MapPin, MoreHorizontal, Eye, Edit, Trash2, Loader2, History, Upload, Download } from "lucide-react";
import { useSafeDelete } from "@/hooks/useSafeDelete";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import { LimitReachedAlert } from "@/components/LimitReachedAlert";
import { ClienteHistoricoDialog } from "@/components/clientes/ClienteHistoricoDialog";
import { ImportDialog } from "@/components/ImportDialog";
import { useAuditCrud } from "@/hooks/useAuditCrud";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";

function useClientesCRUD() {
  const qc = useQueryClient();
  const { empresaId } = useAuth();
  const list = useQuery({
    queryKey: ["clientes", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("*").eq("empresa_id", empresaId!).order("nome");
      if (error) throw error;
      return data;
    },
  });
  const create = useMutation({
    mutationFn: async (c: any) => {
      const { error } = await supabase.from("clientes").insert(c);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clientes"] }),
  });
  const update = useMutation({
    mutationFn: async ({ id, ...c }: { id: string; nome?: string; cpf_cnpj?: string; telefone?: string; email?: string; endereco?: string }) => {
      const { error } = await supabase.from("clientes").update(c).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clientes"] }),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("clientes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clientes"] }),
  });
  return { list, create, update, remove };
}

const Clientes = () => {
  const [searchParams] = useSearchParams();
  const idParam = searchParams.get("id") || "";
  const tsParam = searchParams.get("_t") || "";
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Tables<"clientes"> | null>(null);
  const [form, setForm] = useState({ nome: "", cpf_cnpj: "", telefone: "", email: "", endereco: "" });
  const { deleteTarget, requestDelete, confirmDelete, cancelDelete, isDeleteOpen } = useSafeDelete<Tables<"clientes">>();
  const [historicoCliente, setHistoricoCliente] = useState<Tables<"clientes"> | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const { toast } = useToast();
  const { empresaId } = useAuth();
  const { canCreateCliente, limits, usage } = usePlanLimits();
  const { list, create, update, remove } = useClientesCRUD();
  const { logInsert, logUpdate, logDelete } = useAuditCrud();
  const { page } = useTipoEmpresaConfig();
  const pc = page("clientes");
  const clientes = list.data || [];

  // Auto-open edit dialog when arriving from global search
  useEffect(() => {
    if (idParam && clientes.length > 0) {
      const found = clientes.find(c => c.id === idParam);
      if (found) {
        openEdit(found);
      }
    }
  }, [idParam, tsParam, clientes]);

  const filtered = clientes.filter(c => {
    const term = searchTerm.toLowerCase();
    return !term ||
      c.nome.toLowerCase().includes(term) ||
      (c.cpf_cnpj || "").toLowerCase().includes(term) ||
      (c.email || "").toLowerCase().includes(term) ||
      (c.telefone || "").toLowerCase().includes(term) ||
      (c.endereco || "").toLowerCase().includes(term);
  });

  const openNew = () => {
    setEditing(null);
    setForm({ nome: "", cpf_cnpj: "", telefone: "", email: "", endereco: "" });
    setDialogOpen(true);
  };

  const openEdit = (c: Tables<"clientes">) => {
    setEditing(c);
    setForm({ nome: c.nome, cpf_cnpj: c.cpf_cnpj || "", telefone: c.telefone || "", email: c.email || "", endereco: c.endereco || "" });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        const oldData = { nome: editing.nome, cpf_cnpj: editing.cpf_cnpj, telefone: editing.telefone, email: editing.email, endereco: editing.endereco };
        await update.mutateAsync({ id: editing.id, ...form });
        logUpdate("clientes", editing.id, oldData, form);
        toast({ title: "Cliente atualizado!" });
      } else {
        const { data } = await supabase.from("clientes").insert({ ...form, empresa_id: empresaId }).select("id").single();
        if (data) logInsert("clientes", data.id, form);
        list.refetch();
        toast({ title: "Cliente cadastrado!", description: "O cliente foi adicionado com sucesso." });
      }
      setDialogOpen(false);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const handleDelete = () => {
    if (deleteTarget) {
      logDelete("clientes", deleteTarget.id, { nome: deleteTarget.nome });
    }
    confirmDelete((id) => remove.mutateAsync(id));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary"><Users className="h-5 w-5" /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{pc.title}</h1>
            <p className="text-sm text-muted-foreground">{pc.description}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => {
            const ws = XLSX.utils.json_to_sheet((list.data || []).map((c: any) => ({
              Nome: c.nome, "CPF/CNPJ": c.cpf_cnpj || "", Telefone: c.telefone || "", Email: c.email || "", Endereço: c.endereco || "",
            })));
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Clientes");
            XLSX.writeFile(wb, `clientes-${new Date().toISOString().slice(0,10)}.xlsx`);
            toast({ title: "Exportado!", description: "Planilha gerada com sucesso." });
          }}><Download className="h-3.5 w-3.5" />Exportar</Button>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setImportOpen(true)}><Upload className="h-3.5 w-3.5" />Importar</Button>
          <Button size="sm" className="gap-1.5" onClick={openNew} disabled={!canCreateCliente}><Plus className="h-3.5 w-3.5" />{pc.newButtonLabel}</Button>
        </div>
      </div>

      {!canCreateCliente && limits.maxClientes !== null && (
        <LimitReachedAlert resource="clientes" current={usage.clientes} max={limits.maxClientes} />
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="glass-card"><CardContent className="p-4"><p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Total de {pc.entityPlural}</p><p className="text-2xl font-bold font-mono mt-1 text-primary">{clientes.length}</p></CardContent></Card>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input placeholder={pc.searchPlaceholder} className="h-8 pl-8 text-sm bg-secondary border-border/50" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
      </div>

      <Card className="glass-card">
        <CardContent className="p-0">
          {list.isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">{pc.entitySingular}</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">CPF/CNPJ</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Contato</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden sm:table-cell">Endereço</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(c => (
                    <tr key={c.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary">
                            {c.nome.split(' ').map(n => n[0]).join('').slice(0, 2)}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{c.nome}</p>
                            <p className="text-xs text-muted-foreground md:hidden">{c.telefone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-muted-foreground hidden md:table-cell">{c.cpf_cnpj || "—"}</td>
                      <td className="py-3 px-4 hidden lg:table-cell">
                        <div className="space-y-0.5">
                          {c.telefone && <div className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3" />{c.telefone}</div>}
                          {c.email && <div className="flex items-center gap-1 text-xs text-muted-foreground"><Mail className="h-3 w-3" />{c.email}</div>}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-muted-foreground hidden sm:table-cell">{c.endereco || "—"}</td>
                      <td className="py-3 px-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEdit(c)}><Edit className="h-3.5 w-3.5 mr-2" />Editar</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setHistoricoCliente(c)}><History className="h-3.5 w-3.5 mr-2" />Histórico</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => requestDelete(c)}><Trash2 className="h-3.5 w-3.5 mr-2" />Excluir</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !list.isLoading && (
                    <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Nenhum cliente encontrado.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-4 py-3 border-t border-border/50">
            <p className="text-xs text-muted-foreground">Mostrando {filtered.length} de {clientes.length} clientes</p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Cliente" : "Novo Cliente"}</DialogTitle>
            <DialogDescription>{editing ? "Atualize os dados do cliente." : "Preencha os dados do cliente."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Nome completo</Label><Input value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))} required /></div>
              <div className="space-y-2"><Label>CPF / CNPJ</Label><Input value={form.cpf_cnpj} onChange={e => setForm(p => ({ ...p, cpf_cnpj: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Telefone</Label><Input value={form.telefone} onChange={e => setForm(p => ({ ...p, telefone: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} /></div>
            </div>
            <div className="space-y-2"><Label>Endereço</Label><Input value={form.endereco} onChange={e => setForm(p => ({ ...p, endereco: e.target.value }))} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={create.isPending || update.isPending}>{(create.isPending || update.isPending) ? "Salvando..." : "Salvar"}</Button>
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

      <ClienteHistoricoDialog
        cliente={historicoCliente}
        open={!!historicoCliente}
        onOpenChange={(v) => { if (!v) setHistoricoCliente(null); }}
      />
      <ImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Importar Clientes"
        templateFileName="modelo_clientes"
        fields={[
          { key: "nome", label: "Nome", required: true },
          { key: "telefone", label: "Telefone" },
          { key: "email", label: "Email" },
          { key: "endereco", label: "Endereço" },
          { key: "cpf_cnpj", label: "CPF/CNPJ" },
        ]}
        onImport={async (rows) => {
          const { error } = await supabase.from("clientes").insert(
            rows.map((r) => ({ nome: r.nome, telefone: r.telefone || null, email: r.email || null, endereco: r.endereco || null, cpf_cnpj: r.cpf_cnpj || null, empresa_id: empresaId }))
          );
          if (error) throw error;
          list.refetch();
          toast({ title: "Clientes importados!", description: `${rows.length} cliente(s) adicionado(s).` });
        }}
      />
    </div>
  );
};

export default Clientes;
