import { useState } from "react";
import { KeyRound, Plus, Copy, Ban, Loader2, MoreHorizontal, RefreshCw, Calendar, Eye, Pause, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

function generateKey(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const group = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `CTOS-${group()}-${group()}-${group()}`;
}

const LICENSE_TYPES = [
  { value: "teste", label: "Teste", days: 7, description: "7 dias" },
  { value: "mensal", label: "Mensal", days: 30, description: "30 dias" },
  { value: "trimestral", label: "Trimestral", days: 90, description: "90 dias" },
  { value: "semestral", label: "Semestral", days: 180, description: "180 dias" },
  { value: "anual", label: "Anual", days: 365, description: "365 dias" },
  { value: "vitalicia", label: "Vitalícia", days: null, description: "Uso permanente" },
  { value: "personalizada", label: "Personalizada", days: -1, description: "Definir manualmente" },
] as const;

const MANUTENCAO_OPTIONS = [
  { value: "1_ano", label: "1 ano", days: 365 },
  { value: "2_anos", label: "2 anos", days: 730 },
  { value: "sem", label: "Sem manutenção", days: 0 },
  { value: "personalizada", label: "Personalizada", days: -1 },
] as const;

const AdminLicencas = () => {
  const [createOpen, setCreateOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<any>(null);
  const [renewOpen, setRenewOpen] = useState<{ id: string; type: "licenca" | "manutencao"; nome: string } | null>(null);
  const [renewDays, setRenewDays] = useState("365");
  const [tipoLicenca, setTipoLicenca] = useState("anual");
  const [manutencaoOpcao, setManutencaoOpcao] = useState("1_ano");
  const [form, setForm] = useState({
    cliente_nome: "", cliente_email: "", validade_dias: "365",
    max_usuarios: "5", observacoes: "", manutencao_dias: "365",
  });
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: licencas = [], isLoading } = useQuery({
    queryKey: ["admin_licencas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("licencas" as any).select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data as any[];
    },
  });

  const handleTipoChange = (value: string) => {
    setTipoLicenca(value);
    const tipo = LICENSE_TYPES.find(t => t.value === value);
    if (tipo && tipo.days !== null && tipo.days > 0) {
      setForm(p => ({ ...p, validade_dias: String(tipo.days) }));
    } else if (value === "personalizada") {
      setForm(p => ({ ...p, validade_dias: "" }));
    }
  };

  const handleManutencaoChange = (value: string) => {
    setManutencaoOpcao(value);
    const opt = MANUTENCAO_OPTIONS.find(o => o.value === value);
    if (opt && opt.days >= 0) {
      setForm(p => ({ ...p, manutencao_dias: String(opt.days) }));
    } else {
      setForm(p => ({ ...p, manutencao_dias: "" }));
    }
  };

  const createLicenca = useMutation({
    mutationFn: async (data: typeof form) => {
      const isVitalicia = tipoLicenca === "vitalicia";
      let validade: string;
      if (isVitalicia) {
        const dt = new Date(); dt.setFullYear(dt.getFullYear() + 100);
        validade = dt.toISOString();
      } else {
        const dt = new Date(); dt.setDate(dt.getDate() + parseInt(data.validade_dias));
        validade = dt.toISOString();
      }
      let manutencao_valida_ate: string | null = null;
      const mDias = parseInt(data.manutencao_dias);
      if (mDias > 0) {
        const dt = new Date(); dt.setDate(dt.getDate() + mDias);
        manutencao_valida_ate = dt.toISOString();
      }
      const { error } = await supabase.from("licencas" as any).insert({
        chave: generateKey(), cliente_nome: data.cliente_nome,
        cliente_email: data.cliente_email || null, validade,
        max_usuarios: parseInt(data.max_usuarios),
        observacoes: data.observacoes || null,
        tipo_licenca: tipoLicenca, manutencao_valida_ate,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin_licencas"] });
      setCreateOpen(false);
      resetForm();
      toast({ title: "Licença gerada com sucesso!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const resetForm = () => {
    setTipoLicenca("anual");
    setManutencaoOpcao("1_ano");
    setForm({ cliente_nome: "", cliente_email: "", validade_dias: "365", max_usuarios: "5", observacoes: "", manutencao_dias: "365" });
  };

  const revogarLicenca = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("licencas" as any).update({ revogada: true, revogada_em: new Date().toISOString() } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin_licencas"] }); toast({ title: "Licença revogada!" }); },
  });

  const suspenderLicenca = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("licencas" as any).update({ revogada: true, revogada_em: new Date().toISOString() } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin_licencas"] }); toast({ title: "Licença suspensa!" }); },
  });

  const reativarLicenca = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("licencas" as any).update({ revogada: false, revogada_em: null, ativada: false, ativada_em: null, hostname: null, machine_id: null } as any).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin_licencas"] }); toast({ title: "Licença resetada e disponível!" }); },
  });

  const renewMut = useMutation({
    mutationFn: async ({ id, type, days }: { id: string; type: "licenca" | "manutencao"; days: number }) => {
      const lic = licencas.find((l: any) => l.id === id);
      if (!lic) throw new Error("Licença não encontrada");
      if (type === "licenca") {
        const baseDate = new Date(lic.validade) > new Date() ? new Date(lic.validade) : new Date();
        baseDate.setDate(baseDate.getDate() + days);
        const { error } = await supabase.from("licencas" as any).update({ validade: baseDate.toISOString() } as any).eq("id", id);
        if (error) throw error;
      } else {
        const baseDate = lic.manutencao_valida_ate && new Date(lic.manutencao_valida_ate) > new Date()
          ? new Date(lic.manutencao_valida_ate) : new Date();
        baseDate.setDate(baseDate.getDate() + days);
        const { error } = await supabase.from("licencas" as any).update({ manutencao_valida_ate: baseDate.toISOString() } as any).eq("id", id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin_licencas"] });
      setRenewOpen(null);
      toast({ title: "Renovação realizada!" });
    },
    onError: (err: any) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const copyKey = (chave: string) => {
    navigator.clipboard.writeText(chave);
    toast({ title: "Chave copiada!" });
  };

  const getStatus = (lic: any) => {
    if (lic.revogada) return { label: "Revogada", className: "bg-destructive/15 text-destructive" };
    const isVit = lic.tipo_licenca === "vitalicia" || new Date(lic.validade).getFullYear() >= 2100;
    if (!isVit && new Date(lic.validade) < new Date()) return { label: "Expirada", className: "bg-orange-100 text-orange-700" };
    if (lic.ativada) return { label: "Ativa", className: "bg-emerald-100 text-emerald-700" };
    return { label: "Disponível", className: "bg-blue-100 text-blue-700" };
  };

  const getManutencaoStatus = (lic: any) => {
    if (!lic.manutencao_valida_ate) return { label: "N/A", className: "text-muted-foreground" };
    const dt = new Date(lic.manutencao_valida_ate);
    const now = new Date();
    if (dt < now) return { label: `Vencida (${format(dt, "dd/MM/yy")})`, className: "text-destructive" };
    const diffDays = Math.ceil((dt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 30) return { label: `${format(dt, "dd/MM/yy")} (${diffDays}d)`, className: "text-amber-600" };
    return { label: format(dt, "dd/MM/yyyy"), className: "text-emerald-600" };
  };

  const formatTipo = (tipo: string) => {
    const map: Record<string, string> = {
      teste: "Teste", mensal: "Mensal", trimestral: "Trimestral",
      semestral: "Semestral", anual: "Anual", vitalicia: "Vitalícia", personalizada: "Custom",
    };
    return map[tipo] || tipo;
  };

  const formatValidade = (lic: any) => {
    if (lic.tipo_licenca === "vitalicia" || new Date(lic.validade).getFullYear() >= 2100) return "Permanente";
    return format(new Date(lic.validade), "dd/MM/yyyy");
  };

  const totalActive = licencas.filter((l: any) => l.ativada && !l.revogada && (l.tipo_licenca === "vitalicia" || new Date(l.validade).getFullYear() >= 2100 || new Date(l.validade) >= new Date())).length;
  const totalAvailable = licencas.filter((l: any) => !l.ativada && !l.revogada && (l.tipo_licenca === "vitalicia" || new Date(l.validade).getFullYear() >= 2100 || new Date(l.validade) >= new Date())).length;

  const isFormValid = form.cliente_nome.trim() &&
    (tipoLicenca !== "personalizada" || (form.validade_dias && parseInt(form.validade_dias) > 0)) &&
    (manutencaoOpcao !== "personalizada" || (form.manutencao_dias && parseInt(form.manutencao_dias) > 0));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Licenças Self-Hosted</h2>
        <Button size="sm" className="gap-1.5" onClick={() => { resetForm(); setCreateOpen(true); }}>
          <Plus className="h-3.5 w-3.5" />Nova Licença
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="glass-card"><CardContent className="p-4">
          <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Total</p>
          <p className="text-2xl font-bold font-mono mt-1 text-primary">{licencas.length}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4">
          <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Ativas</p>
          <p className="text-2xl font-bold font-mono mt-1 text-emerald-600">{totalActive}</p>
        </CardContent></Card>
        <Card className="glass-card"><CardContent className="p-4">
          <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Disponíveis</p>
          <p className="text-2xl font-bold font-mono mt-1 text-blue-600">{totalAvailable}</p>
        </CardContent></Card>
      </div>

      {/* Licenses table */}
      <Card className="glass-card">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : licencas.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <KeyRound className="h-10 w-10 mb-3 opacity-30" />
              <p className="font-medium">Nenhuma licença gerada.</p>
              <p className="text-xs mt-1">Gere chaves para distribuir a versão self-hosted.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Chave</th>
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Cliente</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden lg:table-cell">Tipo</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Validade</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase hidden md:table-cell">Manutenção</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Status</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {licencas.map((lic: any) => {
                    const status = getStatus(lic);
                    const manut = getManutencaoStatus(lic);
                    return (
                      <tr key={lic.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <code className="text-xs font-mono bg-muted px-2 py-1 rounded">{lic.chave}</code>
                            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => copyKey(lic.chave)}><Copy className="h-3 w-3" /></Button>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-sm">{lic.cliente_nome}</p>
                          {lic.cliente_email && <p className="text-xs text-muted-foreground">{lic.cliente_email}</p>}
                        </td>
                        <td className="py-3 px-4 text-center hidden lg:table-cell">
                          <Badge variant="outline" className="text-[10px] font-normal">{formatTipo(lic.tipo_licenca || "anual")}</Badge>
                        </td>
                        <td className="py-3 px-4 text-center text-xs font-mono">{formatValidade(lic)}</td>
                        <td className="py-3 px-4 text-center hidden md:table-cell">
                          <span className={`text-xs font-mono ${manut.className}`}>{manut.label}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge variant="secondary" className={`text-[10px] ${status.className}`}>{status.label}</Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0"><MoreHorizontal className="h-3.5 w-3.5" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setDetailTarget(lic)}>
                                <Eye className="h-3.5 w-3.5 mr-2" />Visualizar
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => copyKey(lic.chave)}>
                                <Copy className="h-3.5 w-3.5 mr-2" />Copiar Chave
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {!lic.revogada && lic.tipo_licenca !== "vitalicia" && (
                                <DropdownMenuItem onClick={() => { setRenewDays("365"); setRenewOpen({ id: lic.id, type: "licenca", nome: lic.cliente_nome }); }}>
                                  <RefreshCw className="h-3.5 w-3.5 mr-2" />Renovar Licença
                                </DropdownMenuItem>
                              )}
                              {!lic.revogada && (
                                <DropdownMenuItem onClick={() => { setRenewDays("365"); setRenewOpen({ id: lic.id, type: "manutencao", nome: lic.cliente_nome }); }}>
                                  <Clock className="h-3.5 w-3.5 mr-2" />Renovar Manutenção
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              {!lic.revogada ? (
                                <>
                                  <DropdownMenuItem className="text-amber-600" onClick={() => suspenderLicenca.mutate(lic.id)}>
                                    <Pause className="h-3.5 w-3.5 mr-2" />Suspender
                                  </DropdownMenuItem>
                                  <DropdownMenuItem className="text-destructive" onClick={() => revogarLicenca.mutate(lic.id)}>
                                    <Ban className="h-3.5 w-3.5 mr-2" />Revogar
                                  </DropdownMenuItem>
                                </>
                              ) : (
                                <DropdownMenuItem onClick={() => reativarLicenca.mutate(lic.id)}>
                                  <RefreshCw className="h-3.5 w-3.5 mr-2" />Resetar / Reativar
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
            </div>
          )}
        </CardContent>
      </Card>

      {/* License detail dialog */}
      <Dialog open={!!detailTarget} onOpenChange={o => !o && setDetailTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-primary" />Detalhes da Licença</DialogTitle>
          </DialogHeader>
          {detailTarget && (() => {
            const status = getStatus(detailTarget);
            const manut = getManutencaoStatus(detailTarget);
            return (
              <div className="space-y-3 text-sm">
                <div className="flex gap-2"><Badge variant="secondary" className={`${status.className}`}>{status.label}</Badge><Badge variant="outline">{formatTipo(detailTarget.tipo_licenca)}</Badge></div>
                <Separator />
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-xs text-muted-foreground">Chave</p><code className="text-xs font-mono">{detailTarget.chave}</code></div>
                  <div><p className="text-xs text-muted-foreground">Cliente</p><p className="font-medium">{detailTarget.cliente_nome}</p></div>
                  <div><p className="text-xs text-muted-foreground">Email</p><p>{detailTarget.cliente_email || "—"}</p></div>
                  <div><p className="text-xs text-muted-foreground">Máx. Usuários</p><p>{detailTarget.max_usuarios}</p></div>
                  <div><p className="text-xs text-muted-foreground">Validade</p><p>{formatValidade(detailTarget)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Manutenção</p><p className={manut.className}>{manut.label}</p></div>
                  <div><p className="text-xs text-muted-foreground">Machine ID</p><p className="font-mono text-xs truncate">{detailTarget.machine_id || "—"}</p></div>
                  <div><p className="text-xs text-muted-foreground">Hostname</p><p className="truncate">{detailTarget.hostname || "—"}</p></div>
                  <div><p className="text-xs text-muted-foreground">Ativada em</p><p>{detailTarget.ativada_em ? format(new Date(detailTarget.ativada_em), "dd/MM/yyyy HH:mm") : "—"}</p></div>
                  <div><p className="text-xs text-muted-foreground">Criada em</p><p>{format(new Date(detailTarget.created_at), "dd/MM/yyyy HH:mm")}</p></div>
                </div>
                {detailTarget.observacoes && (
                  <>
                    <Separator />
                    <div><p className="text-xs text-muted-foreground">Observações</p><p>{detailTarget.observacoes}</p></div>
                  </>
                )}
              </div>
            );
          })()}
          <DialogFooter><Button variant="outline" onClick={() => setDetailTarget(null)}>Fechar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Renew dialog */}
      <Dialog open={!!renewOpen} onOpenChange={o => !o && setRenewOpen(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{renewOpen?.type === "licenca" ? "Renovar Licença" : "Renovar Manutenção"}</DialogTitle>
            <DialogDescription>
              Adicionar dias para <strong>{renewOpen?.nome}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Dias a adicionar</Label>
              <Input type="number" min="1" value={renewDays} onChange={e => setRenewDays(e.target.value)} />
            </div>
            <div className="flex gap-2">
              {[30, 90, 180, 365].map(d => (
                <Button key={d} type="button" variant={renewDays === String(d) ? "default" : "outline"} size="sm" className="text-xs" onClick={() => setRenewDays(String(d))}>
                  {d}d
                </Button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenewOpen(null)}>Cancelar</Button>
            <Button onClick={() => renewOpen && renewMut.mutate({ id: renewOpen.id, type: renewOpen.type, days: parseInt(renewDays) || 365 })} disabled={renewMut.isPending}>
              {renewMut.isPending ? "Renovando..." : "Renovar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create license dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><KeyRound className="h-5 w-5 text-primary" />Gerar Nova Licença</DialogTitle>
            <DialogDescription>A chave será gerada automaticamente no formato CTOS-XXXX-XXXX-XXXX.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); if (isFormValid) createLicenca.mutate(form); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Nome do cliente</Label><Input value={form.cliente_nome} onChange={e => setForm(p => ({ ...p, cliente_nome: e.target.value }))} required /></div>
              <div className="space-y-1.5"><Label>Email do cliente</Label><Input type="email" value={form.cliente_email} onChange={e => setForm(p => ({ ...p, cliente_email: e.target.value }))} placeholder="Opcional" /></div>
            </div>
            <div className="space-y-1.5">
              <Label>Tipo de licença</Label>
              <Select value={tipoLicenca} onValueChange={handleTipoChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LICENSE_TYPES.map(tipo => (
                    <SelectItem key={tipo.value} value={tipo.value}>
                      <span className="flex items-center gap-2">{tipo.label}<span className="text-muted-foreground text-xs">({tipo.description})</span></span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {tipoLicenca === "personalizada" && (
                <div className="space-y-1.5"><Label>Validade (dias)</Label><Input type="number" min="1" value={form.validade_dias} onChange={e => setForm(p => ({ ...p, validade_dias: e.target.value }))} placeholder="Ex: 45" required /></div>
              )}
              <div className="space-y-1.5"><Label>Máx. usuários</Label><Input type="number" min="1" value={form.max_usuarios} onChange={e => setForm(p => ({ ...p, max_usuarios: e.target.value }))} /></div>
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />Manutenção (atualizações e suporte)</Label>
              <Select value={manutencaoOpcao} onValueChange={handleManutencaoChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MANUTENCAO_OPTIONS.map(opt => (<SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>))}
                </SelectContent>
              </Select>
              {manutencaoOpcao === "personalizada" && (
                <Input type="number" min="1" value={form.manutencao_dias} onChange={e => setForm(p => ({ ...p, manutencao_dias: e.target.value }))} placeholder="Dias de manutenção" className="mt-1.5" />
              )}
              <p className="text-[11px] text-muted-foreground">
                {tipoLicenca === "vitalicia"
                  ? "A licença não expira, mas a manutenção controla acesso a atualizações e suporte."
                  : "Controla o período de acesso a atualizações e suporte técnico."}
              </p>
            </div>
            <div className="space-y-1.5"><Label>Observações</Label><Input value={form.observacoes} onChange={e => setForm(p => ({ ...p, observacoes: e.target.value }))} placeholder="Opcional" /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={createLicenca.isPending || !isFormValid}>{createLicenca.isPending ? "Gerando..." : "Gerar Licença"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminLicencas;
