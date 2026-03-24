import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Truck, Plus, Search, MoreHorizontal, Edit, Trash2, Phone, Mail, Loader2, Upload, Download } from "lucide-react";
import { useSafeDelete } from "@/hooks/useSafeDelete";
import * as XLSX from "xlsx";
import { ImportDialog } from "@/components/ImportDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";
import { useAuditCrud } from "@/hooks/useAuditCrud";

const Fornecedores = () => {
  const [searchParams] = useSearchParams();
  const idParam = searchParams.get("id") || "";
  const tsParam = searchParams.get("_t") || "";
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const { deleteTarget, requestDelete, confirmDelete, cancelDelete, isDeleteOpen } = useSafeDelete<any>();
  const [form, setForm] = useState({ nome: "", contato: "", telefone: "", email: "", cidade: "", categoria: "" });
  const [importOpen, setImportOpen] = useState(false);
  const { toast } = useToast();
  const { empresaId } = useAuth();
  const qc = useQueryClient();
  const { page } = useTipoEmpresaConfig();
  const pc = page("fornecedores");
  const { logInsert, logUpdate, logDelete } = useAuditCrud();

  const { data: fornecedores = [], isLoading } = useQuery({
    queryKey: ["fornecedores", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase.from("fornecedores" as any).select("*").eq("empresa_id", empresaId!).order("nome");
      if (error) throw error;
      return data as any[];
    },
  });

  const createMut = useMutation({
    mutationFn: async (f: any) => {
      const { error } = await supabase.from("fornecedores" as any).insert(f);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fornecedores"] }),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, ...f }: any) => {
      const { error } = await supabase.from("fornecedores" as any).update(f).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fornecedores"] }),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("fornecedores" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fornecedores"] }),
  });

  // Auto-open edit dialog when arriving from global search
  useEffect(() => {
    if (idParam && fornecedores.length > 0) {
      const found = fornecedores.find((f: any) => f.id === idParam);
      if (found) openEdit(found);
    }
  }, [idParam, tsParam, fornecedores]);

  const filtered = fornecedores.filter((f: any) => {
    const term = searchTerm.toLowerCase();
    return !term ||
      (f.nome || "").toLowerCase().includes(term) ||
      (f.categoria || "").toLowerCase().includes(term) ||
      (f.contato || "").toLowerCase().includes(term) ||
      (f.telefone || "").toLowerCase().includes(term) ||
      (f.email || "").toLowerCase().includes(term) ||
      (f.cidade || "").toLowerCase().includes(term);
  });

  const openNew = () => {
    setEditing(null);
    setForm({ nome: "", contato: "", telefone: "", email: "", cidade: "", categoria: "" });
    setDialogOpen(true);
  };

  const openEdit = (f: any) => {
    setEditing(f);
    setForm({ nome: f.nome || "", contato: f.contato || "", telefone: f.telefone || "", email: f.email || "", cidade: f.cidade || "", categoria: f.categoria || "" });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        const oldData = { nome: editing.nome, contato: editing.contato, telefone: editing.telefone, email: editing.email, cidade: editing.cidade, categoria: editing.categoria };
        await updateMut.mutateAsync({ id: editing.id, ...form });
        logUpdate("fornecedores", editing.id, oldData, form);
        toast({ title: "Fornecedor atualizado!" });
      } else {
        const payload = { ...form, empresa_id: empresaId };
        const { data } = await supabase.from("fornecedores" as any).insert(payload).select("id").single();
        if (data) logInsert("fornecedores", (data as any).id, payload);
        qc.invalidateQueries({ queryKey: ["fornecedores"] });
        toast({ title: "Fornecedor cadastrado!" });
      }
      setDialogOpen(false);
    } catch (err: any) {
      toast({ title: "Erro", description: err.message, variant: "destructive" });
    }
  };

  const handleDelete = () => {
    const target = deleteTarget;
    confirmDelete(async (id) => {
      await deleteMut.mutateAsync(id);
      if (target) logDelete("fornecedores", id, { nome: target.nome });
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary"><Truck className="h-5 w-5" /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{pc.title}</h1>
            <p className="text-sm text-muted-foreground">{pc.description}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => {
            const ws = XLSX.utils.json_to_sheet((fornecedores || []).map((f: any) => ({
              Nome: f.nome, Contato: f.contato || "", Telefone: f.telefone || "", Email: f.email || "", Cidade: f.cidade || "", Categoria: f.categoria || "",
            })));
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Fornecedores");
            XLSX.writeFile(wb, `fornecedores-${new Date().toISOString().slice(0,10)}.xlsx`);
            toast({ title: "Exportado!", description: "Planilha gerada com sucesso." });
          }}><Download className="h-3.5 w-3.5" />Exportar</Button>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setImportOpen(true)}><Upload className="h-3.5 w-3.5" />Importar</Button>
          <Button size="sm" className="gap-1.5" onClick={openNew}><Plus className="h-3.5 w-3.5" />{pc.newButtonLabel}</Button>
        </div>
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
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Fornecedor</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">Contato</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden sm:table-cell">Categoria</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Cidade</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((f: any) => (
                    <tr key={f.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-medium">{f.nome}</td>
                      <td className="py-3 px-4 hidden md:table-cell">
                        <div className="space-y-0.5">
                          {f.telefone && <div className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3" />{f.telefone}</div>}
                          {f.email && <div className="flex items-center gap-1 text-xs text-muted-foreground"><Mail className="h-3 w-3" />{f.email}</div>}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground text-sm hidden sm:table-cell">{f.categoria || "—"}</td>
                      <td className="py-3 px-4 text-muted-foreground text-sm hidden lg:table-cell">{f.cidade || "—"}</td>
                      <td className="py-3 px-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEdit(f)}><Edit className="h-3.5 w-3.5 mr-2" />Editar</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => requestDelete(f)}><Trash2 className="h-3.5 w-3.5 mr-2" />Excluir</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !isLoading && (
                    <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Nenhum fornecedor encontrado.</td></tr>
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
            <DialogTitle>{editing ? "Editar Fornecedor" : "Novo Fornecedor"}</DialogTitle>
            <DialogDescription>{editing ? "Atualize os dados." : "Cadastre um novo fornecedor."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Razão Social</Label><Input value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))} required /></div>
              <div className="space-y-2"><Label>Pessoa de contato</Label><Input value={form.contato} onChange={e => setForm(p => ({ ...p, contato: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Telefone</Label><Input value={form.telefone} onChange={e => setForm(p => ({ ...p, telefone: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Categoria</Label><Input value={form.categoria} onChange={e => setForm(p => ({ ...p, categoria: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Cidade</Label><Input value={form.cidade} onChange={e => setForm(p => ({ ...p, cidade: e.target.value }))} /></div>
            </div>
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
        title="Importar Fornecedores"
        templateFileName="modelo-fornecedores"
        fields={[
          { key: "nome", label: "Nome", required: true },
          { key: "contato", label: "Contato" },
          { key: "telefone", label: "Telefone" },
          { key: "email", label: "Email" },
          { key: "cidade", label: "Cidade" },
          { key: "categoria", label: "Categoria" },
        ]}
        onImport={async (rows) => {
          for (const row of rows) {
            const nome = (row["nome"] || "").toString().trim();
            if (!nome) continue;
            await createMut.mutateAsync({
              nome,
              contato: row["contato"] || null,
              telefone: row["telefone"] || null,
              email: row["email"] || null,
              cidade: row["cidade"] || null,
              categoria: row["categoria"] || null,
              empresa_id: empresaId,
            });
          }
        }}
      />
    </div>
  );
};

export default Fornecedores;
