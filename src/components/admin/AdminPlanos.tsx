import { useState } from "react";
import { Crown, Plus, Edit, Loader2, Check, X, MoreHorizontal, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const AdminPlanos = () => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    nome: "", slug: "", preco: "", max_usuarios: "2", max_clientes: "200",
    max_ordens_mes: "50", ativo: true, recursos: "",
  });
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: planos = [], isLoading } = useQuery({
    queryKey: ["planos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("planos" as any).select("*").order("preco");
      if (error) throw error;
      return data as any[];
    },
  });

  const { data: empresas = [] } = useQuery({
    queryKey: ["admin_empresas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("empresa").select("id, plano_id");
      if (error) throw error;
      return data;
    },
  });

  const saveMut = useMutation({
    mutationFn: async (data: any) => {
      const payload = {
        nome: data.nome,
        slug: data.slug,
        preco: parseFloat(data.preco) || 0,
        max_usuarios: data.max_usuarios === "-1" ? -1 : parseInt(data.max_usuarios) || 2,
        max_clientes: data.max_clientes === "-1" ? -1 : parseInt(data.max_clientes) || 200,
        max_ordens_mes: data.max_ordens_mes === "-1" ? -1 : parseInt(data.max_ordens_mes) || 50,
        ativo: data.ativo,
        recursos: data.recursos ? JSON.parse(data.recursos) : [],
      };
      if (editing) {
        const { error } = await supabase.from("planos" as any).update(payload as any).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("planos" as any).insert(payload as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["planos"] });
      setDialogOpen(false);
      toast({ title: editing ? "Plano atualizado!" : "Plano criado!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const toggleAtivoMut = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { error } = await supabase.from("planos" as any).update({ ativo } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["planos"] });
      toast({ title: "Status do plano atualizado!" });
    },
  });

  const openNew = () => {
    setEditing(null);
    setForm({ nome: "", slug: "", preco: "", max_usuarios: "2", max_clientes: "200", max_ordens_mes: "50", ativo: true, recursos: "" });
    setDialogOpen(true);
  };

  const openEdit = (p: any) => {
    setEditing(p);
    setForm({
      nome: p.nome, slug: p.slug, preco: String(p.preco),
      max_usuarios: String(p.max_usuarios), max_clientes: String(p.max_clientes),
      max_ordens_mes: String(p.max_ordens_mes), ativo: p.ativo,
      recursos: p.recursos ? JSON.stringify(p.recursos, null, 2) : "",
    });
    setDialogOpen(true);
  };

  const empresasCount = (planoId: string) => empresas.filter(e => e.plano_id === planoId).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Gestão de Planos</h2>
        <Button size="sm" className="gap-1.5" onClick={openNew}>
          <Plus className="h-3.5 w-3.5" />Novo Plano
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : (
        <Card className="glass-card">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Plano</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Preço</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Usuários</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Clientes</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">OS/mês</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Empresas</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Status</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {planos.map((p: any) => (
                    <tr key={p.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-medium">{p.nome}</p>
                        <p className="text-xs text-muted-foreground">{p.slug}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-sm">R$ {Number(p.preco).toFixed(0)}<span className="text-xs text-muted-foreground">/mês</span></td>
                      <td className="py-3 px-4 text-center font-mono">{p.max_usuarios === -1 ? "∞" : p.max_usuarios}</td>
                      <td className="py-3 px-4 text-center font-mono">{p.max_clientes === -1 ? "∞" : p.max_clientes}</td>
                      <td className="py-3 px-4 text-center font-mono">{p.max_ordens_mes === -1 ? "∞" : p.max_ordens_mes}</td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant="outline" className="text-[10px]">{empresasCount(p.id)}</Badge>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant="secondary" className={`text-[10px] ${p.ativo ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
                          {p.ativo ? "Ativo" : "Inativo"}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEdit(p)}>
                              <Edit className="h-3.5 w-3.5 mr-2" />Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toggleAtivoMut.mutate({ id: p.id, ativo: !p.ativo })}>
                              {p.ativo ? <X className="h-3.5 w-3.5 mr-2" /> : <Check className="h-3.5 w-3.5 mr-2" />}
                              {p.ativo ? "Desativar" : "Ativar"}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-primary" />
              {editing ? "Editar Plano" : "Novo Plano"}
            </DialogTitle>
            <DialogDescription>{editing ? "Atualize os dados do plano." : "Cadastre um novo plano de assinatura."}</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); saveMut.mutate(form); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Nome</Label>
                <Input value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))} required />
              </div>
              <div className="space-y-1.5">
                <Label>Slug</Label>
                <Input value={form.slug} onChange={e => setForm(p => ({ ...p, slug: e.target.value }))} required placeholder="ex: basico" disabled={!!editing} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Preço mensal (R$)</Label>
                <Input type="number" step="0.01" value={form.preco} onChange={e => setForm(p => ({ ...p, preco: e.target.value }))} required />
              </div>
              <div className="flex items-center gap-3 pt-6">
                <Switch checked={form.ativo} onCheckedChange={v => setForm(p => ({ ...p, ativo: v }))} />
                <Label>Plano ativo</Label>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Máx. Usuários</Label>
                <Input value={form.max_usuarios} onChange={e => setForm(p => ({ ...p, max_usuarios: e.target.value }))} placeholder="-1 = ilimitado" />
              </div>
              <div className="space-y-1.5">
                <Label>Máx. Clientes</Label>
                <Input value={form.max_clientes} onChange={e => setForm(p => ({ ...p, max_clientes: e.target.value }))} placeholder="-1 = ilimitado" />
              </div>
              <div className="space-y-1.5">
                <Label>Máx. OS/mês</Label>
                <Input value={form.max_ordens_mes} onChange={e => setForm(p => ({ ...p, max_ordens_mes: e.target.value }))} placeholder="-1 = ilimitado" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Recursos (JSON)</Label>
              <Textarea rows={3} value={form.recursos} onChange={e => setForm(p => ({ ...p, recursos: e.target.value }))} placeholder='["recurso1", "recurso2"]' />
              <p className="text-[10px] text-muted-foreground">Lista de recursos em formato JSON array. Deixe vazio se não houver.</p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saveMut.isPending}>
                <Save className="h-3.5 w-3.5 mr-2" />
                {saveMut.isPending ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPlanos;
