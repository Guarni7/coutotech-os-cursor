import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Wrench, Plus, Search, MoreHorizontal, Edit, Trash2, Loader2, Upload, Download } from "lucide-react";
import { useSafeDelete } from "@/hooks/useSafeDelete";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";
import { ImportDialog } from "@/components/ImportDialog";
import { useTipoEmpresaConfig } from "@/hooks/useTipoEmpresaConfig";
import { useAuditCrud } from "@/hooks/useAuditCrud";

const Servicos = () => {
  const [searchParams] = useSearchParams();
  const idParam = searchParams.get("id") || "";
  const tsParam = searchParams.get("_t") || "";
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Tables<"servicos"> | null>(null);
  const { deleteTarget, requestDelete, confirmDelete, cancelDelete, isDeleteOpen } = useSafeDelete<Tables<"servicos">>();
  const [form, setForm] = useState({ nome: "", descricao: "", preco: "", duracao: "" });
  const [importOpen, setImportOpen] = useState(false);
  const { toast } = useToast();
  const { empresaId } = useAuth();
  const qc = useQueryClient();
  const { page } = useTipoEmpresaConfig();
  const pc = page("servicos");
  const { logInsert, logUpdate, logDelete } = useAuditCrud();

  const { data: servicos = [], isLoading } = useQuery({
    queryKey: ["servicos", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data, error } = await supabase.from("servicos").select("*").eq("empresa_id", empresaId!).order("nome");
      if (error) throw error;
      return data;
    },
  });

  const createMut = useMutation({
    mutationFn: async (s: any) => {
      const { error } = await supabase.from("servicos").insert(s);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["servicos"] }),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, ...s }: any) => {
      const { error } = await supabase.from("servicos").update(s).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["servicos"] }),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("servicos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["servicos"] }),
  });

  // Auto-open edit dialog when arriving from global search
  useEffect(() => {
    if (idParam && servicos.length > 0) {
      const found = servicos.find(s => s.id === idParam);
      if (found) openEdit(found);
    }
  }, [idParam, tsParam, servicos]);

  const filtered = servicos.filter(s => {
    const term = searchTerm.toLowerCase();
    return !term ||
      s.nome.toLowerCase().includes(term) ||
      (s.descricao || "").toLowerCase().includes(term) ||
      (s.duracao || "").toLowerCase().includes(term);
  });

  const openNew = () => {
    setEditing(null);
    setForm({ nome: "", descricao: "", preco: "", duracao: "" });
    setDialogOpen(true);
  };

  const openEdit = (s: Tables<"servicos">) => {
    setEditing(s);
    setForm({ nome: s.nome, descricao: s.descricao || "", preco: String(s.preco || ""), duracao: s.duracao || "" });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { nome: form.nome, descricao: form.descricao || null, preco: parseFloat(form.preco) || 0, duracao: form.duracao || null };
    try {
      if (editing) {
        const oldData = { nome: editing.nome, descricao: editing.descricao, preco: editing.preco, duracao: editing.duracao };
        await updateMut.mutateAsync({ id: editing.id, ...payload });
        logUpdate("servicos", editing.id, oldData, payload);
        toast({ title: "Serviço atualizado!" });
      } else {
        const { data } = await supabase.from("servicos").insert({ ...payload, empresa_id: empresaId }).select("id").single();
        if (data) logInsert("servicos", data.id, payload);
        qc.invalidateQueries({ queryKey: ["servicos"] });
        toast({ title: "Serviço cadastrado!", description: "O serviço foi adicionado com sucesso." });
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
      if (target) logDelete("servicos", id, { nome: target.nome });
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary"><Wrench className="h-5 w-5" /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{pc.title}</h1>
            <p className="text-sm text-muted-foreground">{pc.description}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => {
            const ws = XLSX.utils.json_to_sheet(servicos.map((s: any) => ({
              Nome: s.nome, Descrição: s.descricao || "", Preço: s.preco, Duração: s.duracao || "",
            })));
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Serviços");
            XLSX.writeFile(wb, `servicos-${new Date().toISOString().slice(0,10)}.xlsx`);
            toast({ title: "Exportado!", description: "Planilha gerada com sucesso." });
          }}><Download className="h-3.5 w-3.5" />Exportar</Button>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setImportOpen(true)}><Upload className="h-3.5 w-3.5" />Importar</Button>
          <Button size="sm" className="gap-1.5" onClick={openNew}><Plus className="h-3.5 w-3.5" />{pc.newButtonLabel}</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="glass-card"><CardContent className="p-4"><p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Total {pc.entityPlural}</p><p className="text-2xl font-bold font-mono mt-1 text-primary">{servicos.length}</p></CardContent></Card>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input placeholder="Buscar serviço..." className="h-8 pl-8 text-sm bg-secondary border-border/50" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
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
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Serviço</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">Descrição</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Duração</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Preço</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(s => (
                    <tr key={s.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-medium">{s.nome}</td>
                      <td className="py-3 px-4 text-xs text-muted-foreground hidden md:table-cell max-w-[200px] truncate">{s.descricao || "—"}</td>
                      <td className="py-3 px-4 text-center font-mono text-xs text-muted-foreground hidden lg:table-cell">{s.duracao || "—"}</td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium">R$ {(s.preco || 0).toFixed(2)}</td>
                      <td className="py-3 px-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEdit(s)}><Edit className="h-3.5 w-3.5 mr-2" />Editar</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => requestDelete(s)}><Trash2 className="h-3.5 w-3.5 mr-2" />Excluir</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && !isLoading && (
                    <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Nenhum serviço encontrado.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-4 py-3 border-t border-border/50"><p className="text-xs text-muted-foreground">Mostrando {filtered.length} de {servicos.length} serviços</p></div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Serviço" : "Novo Serviço"}</DialogTitle>
            <DialogDescription>{editing ? "Atualize os dados do serviço." : "Cadastre um novo serviço."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2"><Label>Nome do serviço</Label><Input value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))} required /></div>
            <div className="space-y-2"><Label>Descrição</Label><Textarea value={form.descricao} onChange={e => setForm(p => ({ ...p, descricao: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Preço (R$)</Label><Input inputMode="decimal" value={form.preco} onChange={e => setForm(p => ({ ...p, preco: e.target.value }))} placeholder="0,00" required /></div>
              <div className="space-y-2"><Label>Duração</Label><Input value={form.duracao} onChange={e => setForm(p => ({ ...p, duracao: e.target.value }))} placeholder="Ex: 1h30" /></div>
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
        title="Importar Serviços"
        templateFileName="modelo_servicos"
        fields={[
          { key: "nome", label: "Nome", required: true },
          { key: "preco", label: "Valor" },
          { key: "descricao", label: "Descrição" },
          { key: "duracao", label: "Duração" },
        ]}
        onImport={async (rows) => {
          const { error } = await supabase.from("servicos").insert(
            rows.map((r) => ({
              nome: r.nome,
              preco: parseFloat(String(r.preco).replace(",", ".")) || 0,
              descricao: r.descricao || null,
              duracao: r.duracao || null,
              empresa_id: empresaId,
            }))
          );
          if (error) throw error;
          qc.invalidateQueries({ queryKey: ["servicos"] });
          toast({ title: "Serviços importados!", description: `${rows.length} serviço(s) adicionado(s).` });
        }}
      />
    </div>
  );
};

export default Servicos;
