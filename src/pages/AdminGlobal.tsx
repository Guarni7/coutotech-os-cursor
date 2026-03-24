import { useState, useEffect, useCallback } from "react";
import { Shield, Plus, MoreHorizontal, Ban, CheckCircle, Loader2, Trash2, Crown, MailCheck, KeyRound, Building2, Phone, Mail, MapPin, Globe, Calendar, Users, FileText, ChevronRight, Eye, Check, X, LayoutDashboard, CreditCard } from "lucide-react";
import AdminLicencas from "@/components/admin/AdminLicencas";
import AdminPlanos from "@/components/admin/AdminPlanos";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const statusLabels: Record<string, { label: string; className: string }> = {
  teste_gratis: { label: "Trial", className: "bg-blue-100 text-blue-700" },
  ativa: { label: "Ativa", className: "bg-emerald-100 text-emerald-700" },
  pendente: { label: "Pendente", className: "bg-yellow-100 text-yellow-700" },
  vencida: { label: "Vencida", className: "bg-orange-100 text-orange-700" },
  cancelada: { label: "Cancelada", className: "bg-muted text-muted-foreground" },
  bloqueada: { label: "Bloqueada", className: "bg-destructive/15 text-destructive" },
};

const PLAN_FEATURES: Record<string, string[]> = {
  basico: ["1 usuário", "50 clientes", "50 OS/mês", "Ordens de serviço", "Cadastro de clientes", "Geração de PDF"],
  profissional: ["5 usuários", "1.000 clientes", "OS ilimitadas", "Tudo do Básico", "Agenda de serviços", "Vendas e faturamento", "Relatórios completos", "Notificações WhatsApp"],
  empresarial: ["Usuários ilimitados", "Clientes ilimitados", "OS ilimitadas", "Tudo do Profissional", "Multi-técnicos", "Suporte prioritário", "Personalização completa", "Backup automático"],
};

const AdminGlobal = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; nome: string } | null>(null);
  const [planTarget, setPlanTarget] = useState<{ id: string; nome: string; plano_id: string | null; assinatura_status: string } | null>(null);
  const [confirmEmailOpen, setConfirmEmailOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [confirmingEmail, setConfirmingEmail] = useState(false);
  const [detailTarget, setDetailTarget] = useState<any>(null);
  const [form, setForm] = useState({ nome: "", cnpj: "", telefone: "", email: "" });
  const { toast } = useToast();
  const qc = useQueryClient();

  // Direct fetch to avoid React Query cache issues with forceMount
  const [empresas, setEmpresas] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [empresasError, setEmpresasError] = useState<any>(null);

  const fetchEmpresas = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.from("empresa").select("*").order("created_at", { ascending: false });
      if (error) {
        console.error("Erro ao carregar empresas:", error);
        setEmpresasError(error);
      } else {
        console.log("Empresas carregadas:", data?.length, "Primeiro:", data?.[0]?.nome, data?.[0]?.status);
        setEmpresas(data || []);
        setEmpresasError(null);
      }
    } catch (err) {
      console.error("Erro inesperado:", err);
      setEmpresasError(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch on mount and when tab changes to empresas/dashboard
  useEffect(() => {
    fetchEmpresas();
  }, [fetchEmpresas]);

  // Refetch when switching to empresas tab
  useEffect(() => {
    if (activeTab === "empresas" || activeTab === "dashboard") {
      fetchEmpresas();
    }
  }, [activeTab, fetchEmpresas]);

  const { data: profiles = [] } = useQuery({
    queryKey: ["admin_profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: planos = [] } = useQuery({
    queryKey: ["planos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("planos" as any).select("*").order("preco");
      if (error) throw error;
      return data as any[];
    },
  });

  const toggleStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const newStatus = status === "ativo" ? "bloqueado" : "ativo";
      const { error } = await supabase.from("empresa").update({ status: newStatus } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => fetchEmpresas(),
  });

  const updatePlano = useMutation({
    mutationFn: async ({ empresaId, planoId, ativar }: { empresaId: string; planoId: string; ativar: boolean }) => {
      const updateData: any = { plano_id: planoId };
      if (ativar) {
        const now = new Date();
        const venc = new Date();
        venc.setDate(venc.getDate() + 30);
        updateData.assinatura_status = "ativa";
        updateData.assinatura_inicio = now.toISOString();
        updateData.assinatura_vencimento = venc.toISOString();
      }
      const { error } = await supabase.from("empresa").update(updateData).eq("id", empresaId);
      if (error) throw error;
    },
    onSuccess: () => {
      fetchEmpresas();
      setPlanTarget(null);
      toast({ title: "Plano atualizado com sucesso!" });
    },
    onError: (err: any) => {
      toast({ title: "Erro ao atualizar plano", description: err.message, variant: "destructive" });
    },
  });

  const deleteEmpresa = useMutation({
    mutationFn: async (empresaId: string) => {
      await supabase.from("os_servicos").delete().in("ordem_id",
        (await supabase.from("ordens_servico").select("id").eq("empresa_id", empresaId)).data?.map((o: any) => o.id) || []
      );
      await supabase.from("os_produtos").delete().in("ordem_id",
        (await supabase.from("ordens_servico").select("id").eq("empresa_id", empresaId)).data?.map((o: any) => o.id) || []
      );
      await supabase.from("ordens_servico").delete().eq("empresa_id", empresaId);
      await supabase.from("venda_itens").delete().in("venda_id",
        (await supabase.from("vendas").select("id").eq("empresa_id", empresaId)).data?.map((v: any) => v.id) || []
      );
      await supabase.from("vendas").delete().eq("empresa_id", empresaId);
      await supabase.from("clientes").delete().eq("empresa_id", empresaId);
      await supabase.from("fornecedores").delete().eq("empresa_id", empresaId);
      await supabase.from("produtos").delete().eq("empresa_id", empresaId);
      await supabase.from("servicos").delete().eq("empresa_id", empresaId);
      const empProfiles = (await supabase.from("profiles").select("id").eq("empresa_id", empresaId)).data || [];
      for (const p of empProfiles) {
        await supabase.from("user_roles").delete().eq("user_id", (p as any).id);
      }
      await supabase.from("profiles").delete().eq("empresa_id", empresaId);
      const { error } = await supabase.from("empresa").delete().eq("id", empresaId);
      if (error) throw error;
    },
    onSuccess: () => {
      fetchEmpresas();
      qc.invalidateQueries({ queryKey: ["admin_profiles"] });
      setDeleteTarget(null);
      toast({ title: "Empresa excluída com sucesso!" });
    },
    onError: (err: any) => {
      toast({ title: "Erro ao excluir", description: err.message, variant: "destructive" });
    },
  });

  const createEmpresa = useMutation({
    mutationFn: async (data: typeof form) => {
      if (data.cnpj) {
        const existing = empresas.find((e: any) => e.cnpj === data.cnpj);
        if (existing) throw new Error(`Já existe uma empresa com o CNPJ ${data.cnpj}`);
      }
      const basicoPlan = planos.find((p: any) => p.slug === "basico");
      const { error } = await supabase.from("empresa").insert({
        nome: data.nome, nome_fantasia: data.nome, cnpj: data.cnpj || null,
        telefone: data.telefone || null, email: data.email || null, plano_id: basicoPlan?.id || null,
      } as any);
      if (error) {
        if (error.message?.includes("empresa_cnpj_unique")) throw new Error(`Já existe uma empresa com o CNPJ ${data.cnpj}`);
        throw error;
      }
    },
    onSuccess: () => {
      fetchEmpresas();
      setCreateOpen(false);
      setForm({ nome: "", cnpj: "", telefone: "", email: "" });
      toast({ title: "Empresa criada!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const usersPerEmpresa = (empresaId: string) => profiles.filter((p: any) => p.empresa_id === empresaId).length;
  const getUsersForEmpresa = (empresaId: string) => profiles.filter((p: any) => p.empresa_id === empresaId);
  const realEmpresas = empresas;
  const totalUsers = profiles.filter((p: any) => p.empresa_id !== null).length;
  const activeEmpresas = realEmpresas.filter((e: any) => (e as any).status === "ativo").length;

  const DetailRow = ({ icon: Icon, label, value }: { icon: any; label: string; value: string | null | undefined }) => (
    <div className="flex items-start gap-3 py-2">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground truncate">{value || "—"}</p>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-destructive/10 text-destructive"><Shield className="h-5 w-5" /></div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Painel do Administrador Global</h1>
            <p className="text-xs text-muted-foreground">Gerencie empresas, planos e estatísticas da plataforma</p>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 min-h-0">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="dashboard" className="gap-1.5 text-xs">
            <LayoutDashboard className="h-3.5 w-3.5" />Dashboard
          </TabsTrigger>
          <TabsTrigger value="empresas" className="gap-1.5 text-xs">
            <Building2 className="h-3.5 w-3.5" />Empresas
          </TabsTrigger>
          <TabsTrigger value="planos" className="gap-1.5 text-xs">
            <CreditCard className="h-3.5 w-3.5" />Planos
          </TabsTrigger>
          <TabsTrigger value="licencas" className="gap-1.5 text-xs">
            <KeyRound className="h-3.5 w-3.5" />Licenças
          </TabsTrigger>
        </TabsList>

        {/* ─── Dashboard Tab ─── */}
        <TabsContent value="dashboard" className="space-y-4 mt-3 flex-1 overflow-y-auto min-h-0">
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="glass-card"><CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Empresas</p>
              <p className="text-2xl font-bold font-mono mt-1 text-primary">{realEmpresas.length}</p>
            </CardContent></Card>
            <Card className="glass-card"><CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Ativas</p>
              <p className="text-2xl font-bold font-mono mt-1 text-emerald-600">{activeEmpresas}</p>
            </CardContent></Card>
            <Card className="glass-card"><CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Usuários</p>
              <p className="text-2xl font-bold font-mono mt-1 text-blue-600">{totalUsers}</p>
            </CardContent></Card>
            <Card className="glass-card"><CardContent className="p-4">
              <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Planos</p>
              <p className="text-2xl font-bold font-mono mt-1 text-purple-600">{planos.length}</p>
            </CardContent></Card>
          </div>

          {/* Plans overview (read-only) */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Visão Geral dos Planos</h2>
              <Button size="sm" variant="ghost" className="text-xs gap-1" onClick={() => setActiveTab("planos")}>
                Gerenciar Planos <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              {planos.map((p: any) => {
                const isPro = p.slug === "profissional";
                const empresasCount = realEmpresas.filter((e: any) => (e as any).plano_id === p.id).length;
                const features = PLAN_FEATURES[p.slug] || [];
                return (
                  <Card key={p.id} className={`glass-card relative overflow-hidden transition-all ${isPro ? "border-primary border-2 shadow-lg md:scale-105 z-10" : "border-border"}`}>
                    {isPro && (
                      <div className="bg-primary text-primary-foreground text-[10px] font-bold px-3 py-1 text-center flex items-center justify-center gap-1">
                        <Crown className="h-3 w-3" />MAIS ESCOLHIDO
                      </div>
                    )}
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold text-foreground">{p.nome}</p>
                          <p className="text-2xl font-bold font-mono text-primary mt-1">
                            R$ {Number(p.preco).toFixed(0)}<span className="text-xs text-muted-foreground font-normal">/mês</span>
                          </p>
                        </div>
                        <Badge variant="secondary" className="text-[10px]">{p.slug}</Badge>
                      </div>
                      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                        <p>Usuários: {p.max_usuarios === -1 ? "Ilimitado" : p.max_usuarios}</p>
                        <p>Clientes: {p.max_clientes === -1 ? "Ilimitado" : p.max_clientes}</p>
                        <p>OS/mês: {p.max_ordens_mes === -1 ? "Ilimitado" : p.max_ordens_mes}</p>
                      </div>
                      {features.length > 0 && (
                        <>
                          <Separator className="my-3" />
                          <ul className="space-y-1">
                            {features.slice(0, 4).map((feat, i) => (
                              <li key={i} className="flex items-center gap-1.5 text-xs text-foreground">
                                <Check className="h-3 w-3 text-emerald-500 flex-shrink-0" /><span>{feat}</span>
                              </li>
                            ))}
                            {features.length > 4 && <li className="text-[10px] text-muted-foreground">+{features.length - 4} recursos</li>}
                          </ul>
                        </>
                      )}
                      <div className="mt-3 flex items-center justify-between">
                        <p className="text-[10px] text-muted-foreground">{empresasCount} empresa(s)</p>
                        <Badge variant="outline" className={`text-[10px] ${empresasCount > 0 ? "border-emerald-500/50 text-emerald-600" : "border-border text-muted-foreground"}`}>
                          {empresasCount > 0 ? "Em uso" : "Sem assinantes"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* ─── Empresas Tab ─── */}
        <TabsContent value="empresas" className="space-y-3 mt-3 flex-1 overflow-y-auto min-h-0">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Empresas Cadastradas</h2>
            <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />Nova Empresa
            </Button>
          </div>
          <Card className="glass-card">
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
              ) : realEmpresas.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Shield className="h-10 w-10 mb-3 opacity-30" />
                  <p className="font-medium">Nenhuma empresa cadastrada ainda.</p>
                </div>
              ) : (
                <div className="overflow-x-auto overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-card z-10">
                      <tr className="border-b border-border/50">
                        <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Empresa</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">CNPJ</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Usuários</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Plano</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Assinatura</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Vencimento</th>
                        <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Status</th>
                        <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {realEmpresas.map((e: any) => {
                        const plano = planos.find((p: any) => p.id === e.plano_id);
                        const assinStatus = statusLabels[e.assinatura_status] || statusLabels["ativa"];
                        return (
                          <tr key={e.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setDetailTarget(e)}>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <div>
                                  <p className="font-medium">{(e.nome_fantasia && e.nome_fantasia.trim()) || (e.nome && e.nome.trim()) || `Empresa ${e.id.slice(0, 8)}`}</p>
                                  {e.email && e.email.trim() && <p className="text-xs text-muted-foreground">{e.email}</p>}
                                </div>
                                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 ml-auto hidden sm:block" />
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-muted-foreground hidden md:table-cell">{(e.cnpj && e.cnpj.trim()) || "—"}</td>
                            <td className="py-3 px-4 text-center font-mono">{usersPerEmpresa(e.id)}</td>
                            <td className="py-3 px-4 text-center"><Badge variant="secondary" className="text-[10px]">{plano?.nome || "—"}</Badge></td>
                            <td className="py-3 px-4 text-center"><Badge variant="secondary" className={`text-[10px] ${assinStatus.className}`}>{assinStatus.label}</Badge></td>
                            <td className="py-3 px-4 text-center text-xs text-muted-foreground font-mono hidden lg:table-cell">
                              {e.assinatura_vencimento ? format(new Date(e.assinatura_vencimento), "dd/MM/yyyy") : "—"}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge variant="secondary" className={`text-[10px] ${e.status === "ativo" ? "bg-emerald-100 text-emerald-700" : "bg-destructive/15 text-destructive"}`}>
                                {e.status === "ativo" ? "Ativa" : "Bloqueada"}
                              </Badge>
                            </td>
                            <td className="py-3 px-4 text-right" onClick={(ev) => ev.stopPropagation()}>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => setDetailTarget(e)}><Eye className="h-3.5 w-3.5 mr-2" />Ver Detalhes</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => setPlanTarget({ id: e.id, nome: (e as any).nome_fantasia || e.nome, plano_id: e.plano_id, assinatura_status: e.assinatura_status })}>
                                    <Crown className="h-3.5 w-3.5 mr-2" />Gerenciar Plano
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => {
                                    const empProfile = profiles.find((p: any) => p.empresa_id === e.id);
                                    setConfirmEmail(empProfile?.email || (e as any).email || "");
                                    setConfirmEmailOpen(true);
                                  }}><MailCheck className="h-3.5 w-3.5 mr-2" />Confirmar E-mail</DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => toggleStatus.mutate({ id: e.id, status: e.status })}>
                                    {e.status === "ativo" ? <Ban className="h-3.5 w-3.5 mr-2" /> : <CheckCircle className="h-3.5 w-3.5 mr-2" />}
                                    {e.status === "ativo" ? "Bloquear" : "Ativar"}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteTarget({ id: e.id, nome: (e as any).nome_fantasia || e.nome })}>
                                    <Trash2 className="h-3.5 w-3.5 mr-2" />Excluir empresa
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Planos Tab ─── */}
        <TabsContent value="planos" className="mt-4">
          <AdminPlanos />
        </TabsContent>

        {/* ─── Licenças Tab ─── */}
        <TabsContent value="licencas" className="mt-4">
          <AdminLicencas />
        </TabsContent>
      </Tabs>

      {/* ── Company Detail Dialog ── */}
      <Dialog open={!!detailTarget} onOpenChange={(open) => !open && setDetailTarget(null)}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              Detalhes da Empresa
            </DialogTitle>
            <DialogDescription>
              Informações completas de <strong>{(detailTarget?.nome_fantasia && detailTarget.nome_fantasia.trim()) || (detailTarget?.nome && detailTarget.nome.trim()) || "Empresa"}</strong>
            </DialogDescription>
          </DialogHeader>
          {detailTarget && (() => {
            const plano = planos.find((p: any) => p.id === detailTarget.plano_id);
            const assinStatus = statusLabels[detailTarget.assinatura_status] || statusLabels["ativa"];
            const empUsers = getUsersForEmpresa(detailTarget.id);
            const features = PLAN_FEATURES[plano?.slug] || [];
            return (
              <div className="space-y-5 py-2">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary" className={`${assinStatus.className}`}>{assinStatus.label}</Badge>
                  <Badge variant="secondary" className={`${detailTarget.status === "ativo" ? "bg-emerald-100 text-emerald-700" : "bg-destructive/15 text-destructive"}`}>
                    {detailTarget.status === "ativo" ? "Ativa" : "Bloqueada"}
                  </Badge>
                  {plano && <Badge variant="outline">{plano.nome}</Badge>}
                </div>
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Dados da Empresa</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0 bg-muted/30 rounded-lg p-3 border border-border/50">
                    <DetailRow icon={Building2} label="Razão Social" value={detailTarget.nome} />
                    <DetailRow icon={Building2} label="Nome Fantasia" value={detailTarget.nome_fantasia} />
                    <DetailRow icon={FileText} label="CNPJ" value={detailTarget.cnpj} />
                    <DetailRow icon={FileText} label="Inscrição Estadual" value={detailTarget.inscricao_estadual} />
                    <DetailRow icon={Phone} label="Telefone" value={detailTarget.telefone} />
                    <DetailRow icon={Phone} label="Celular" value={detailTarget.celular} />
                    <DetailRow icon={Mail} label="E-mail" value={detailTarget.email} />
                    <DetailRow icon={Globe} label="Site" value={detailTarget.site} />
                  </div>
                </div>
                {(detailTarget.endereco || detailTarget.cidade || detailTarget.estado) && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Endereço</p>
                    <div className="bg-muted/30 rounded-lg p-3 border border-border/50">
                      <div className="flex items-start gap-3">
                        <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                        <div className="text-sm">
                          {detailTarget.endereco && <p>{detailTarget.endereco}</p>}
                          {detailTarget.bairro && <p>{detailTarget.bairro}</p>}
                          <p>{[detailTarget.cidade, detailTarget.estado].filter(Boolean).join(" - ")}{detailTarget.cep && ` • CEP: ${detailTarget.cep}`}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Assinatura</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-0 bg-muted/30 rounded-lg p-3 border border-border/50">
                    <DetailRow icon={Crown} label="Plano" value={plano?.nome || "Sem plano"} />
                    <DetailRow icon={Calendar} label="Preço" value={plano ? `R$ ${Number(plano.preco).toFixed(2)}/mês` : "—"} />
                    <DetailRow icon={Calendar} label="Início" value={detailTarget.assinatura_inicio ? format(new Date(detailTarget.assinatura_inicio), "dd/MM/yyyy") : null} />
                    <DetailRow icon={Calendar} label="Vencimento" value={detailTarget.assinatura_vencimento ? format(new Date(detailTarget.assinatura_vencimento), "dd/MM/yyyy") : null} />
                    <DetailRow icon={Calendar} label="Trial" value={detailTarget.trial_dias ? `${detailTarget.trial_dias} dias` : null} />
                    <DetailRow icon={Calendar} label="Cadastrado em" value={format(new Date(detailTarget.created_at), "dd/MM/yyyy 'às' HH:mm")} />
                  </div>
                </div>
                {features.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Recursos do Plano {plano?.nome}</p>
                    <div className="bg-muted/30 rounded-lg p-3 border border-border/50">
                      <div className="grid grid-cols-2 gap-1.5">
                        {features.map((feat, i) => (
                          <div key={i} className="flex items-center gap-1.5 text-xs">
                            <Check className="h-3 w-3 text-emerald-500 flex-shrink-0" /><span className="text-foreground">{feat}</span>
                          </div>
                        ))}
                      </div>
                      {plano && (
                        <div className="mt-3 pt-3 border-t border-border/50 grid grid-cols-3 gap-3 text-center">
                          <div><p className="text-lg font-bold font-mono text-primary">{plano.max_usuarios === -1 ? "∞" : plano.max_usuarios}</p><p className="text-[10px] text-muted-foreground">Usuários</p></div>
                          <div><p className="text-lg font-bold font-mono text-primary">{plano.max_clientes === -1 ? "∞" : plano.max_clientes}</p><p className="text-[10px] text-muted-foreground">Clientes</p></div>
                          <div><p className="text-lg font-bold font-mono text-primary">{plano.max_ordens_mes === -1 ? "∞" : plano.max_ordens_mes}</p><p className="text-[10px] text-muted-foreground">OS/mês</p></div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Usuários ({empUsers.length})</p>
                  {empUsers.length === 0 ? (
                    <p className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-3 border border-border/50">Nenhum usuário vinculado.</p>
                  ) : (
                    <div className="bg-muted/30 rounded-lg border border-border/50 divide-y divide-border/30">
                      {empUsers.map((u: any) => (
                        <div key={u.id} className="flex items-center gap-3 px-3 py-2">
                          <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">{(u.nome || "U")[0].toUpperCase()}</div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{u.nome || "Sem nome"}</p>
                            <p className="text-xs text-muted-foreground truncate">{u.email || "—"}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {detailTarget.observacoes && (
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Observações</p>
                    <p className="text-sm text-foreground bg-muted/30 rounded-lg p-3 border border-border/50 whitespace-pre-wrap">{detailTarget.observacoes}</p>
                  </div>
                )}
              </div>
            );
          })()}
          <DialogFooter className="gap-2 pt-2">
            <Button variant="outline" onClick={() => setDetailTarget(null)}>Fechar</Button>
            <Button variant="outline" onClick={() => {
              const e = detailTarget;
              setPlanTarget({ id: e.id, nome: e.nome_fantasia || e.nome, plano_id: e.plano_id, assinatura_status: e.assinatura_status });
              setDetailTarget(null);
            }}><Crown className="h-3.5 w-3.5 mr-2" />Gerenciar Plano</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create empresa dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nova Empresa</DialogTitle>
            <DialogDescription>Cadastre uma nova empresa na plataforma.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); createEmpresa.mutate(form); }} className="space-y-4">
            <div className="space-y-1.5"><Label>Nome da empresa</Label><Input value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))} required /></div>
            <div className="space-y-1.5"><Label>CNPJ</Label><Input value={form.cnpj} onChange={e => setForm(p => ({ ...p, cnpj: e.target.value }))} placeholder="Opcional — deve ser único" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Telefone</Label><Input value={form.telefone} onChange={e => setForm(p => ({ ...p, telefone: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Email</Label><Input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={createEmpresa.isPending}>{createEmpresa.isPending ? "Salvando..." : "Criar Empresa"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir empresa?</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir <strong>{deleteTarget?.nome}</strong>?
              <br />Todos os dados serão removidos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteTarget && deleteEmpresa.mutate(deleteTarget.id)} disabled={deleteEmpresa.isPending}>
              {deleteEmpresa.isPending ? "Excluindo..." : "Excluir permanentemente"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Plan management dialog */}
      <Dialog open={!!planTarget} onOpenChange={(open) => !open && setPlanTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Crown className="h-5 w-5 text-primary" />Gerenciar Plano</DialogTitle>
            <DialogDescription>Altere o plano e ative a assinatura de <strong>{planTarget?.nome}</strong></DialogDescription>
          </DialogHeader>
          {planTarget && (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Plano</Label>
                <Select value={planTarget.plano_id || ""} onValueChange={(val) => setPlanTarget({ ...planTarget, plano_id: val })}>
                  <SelectTrigger><SelectValue placeholder="Selecione um plano" /></SelectTrigger>
                  <SelectContent>
                    {planos.map((p: any) => (
                      <SelectItem key={p.id} value={p.id}>{p.nome} — R$ {Number(p.preco).toFixed(0)}/mês</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="text-sm text-muted-foreground">
                Status atual: <Badge variant="secondary" className={`text-[10px] ml-1 ${(statusLabels[planTarget.assinatura_status] || statusLabels["ativa"]).className}`}>
                  {(statusLabels[planTarget.assinatura_status] || statusLabels["ativa"]).label}
                </Badge>
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setPlanTarget(null)}>Cancelar</Button>
                <Button variant="outline" onClick={() => planTarget.plano_id && updatePlano.mutate({ empresaId: planTarget.id, planoId: planTarget.plano_id, ativar: false })} disabled={!planTarget.plano_id || updatePlano.isPending}>Só trocar plano</Button>
                <Button onClick={() => planTarget.plano_id && updatePlano.mutate({ empresaId: planTarget.id, planoId: planTarget.plano_id, ativar: true })} disabled={!planTarget.plano_id || updatePlano.isPending}>
                  {updatePlano.isPending ? "Salvando..." : "Ativar assinatura"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm email dialog */}
      <Dialog open={confirmEmailOpen} onOpenChange={setConfirmEmailOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><MailCheck className="h-5 w-5 text-primary" />Confirmar E-mail</DialogTitle>
            <DialogDescription>Confirme manualmente o e-mail de um usuário.</DialogDescription>
          </DialogHeader>
          <form onSubmit={async (e) => {
            e.preventDefault();
            if (!confirmEmail.trim()) return;
            setConfirmingEmail(true);
            try {
              const res = await supabase.functions.invoke("confirm-user-email", { body: { user_email: confirmEmail.trim() } });
              if (res.error) throw res.error;
              if (res.data?.error) throw new Error(res.data.error);
              toast({ title: "E-mail confirmado!", description: `O usuário ${confirmEmail} já pode fazer login.` });
              setConfirmEmailOpen(false);
              setConfirmEmail("");
            } catch (err: any) {
              toast({ title: "Erro ao confirmar", description: err.message, variant: "destructive" });
            } finally { setConfirmingEmail(false); }
          }} className="space-y-4">
            <div className="space-y-1.5">
              <Label>E-mail do usuário</Label>
              <Input type="email" placeholder="usuario@email.com" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setConfirmEmailOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={confirmingEmail}>{confirmingEmail ? "Confirmando..." : "Confirmar E-mail"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminGlobal;
