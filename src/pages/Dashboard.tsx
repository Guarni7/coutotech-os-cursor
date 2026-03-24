import {
  ClipboardList,
  Users,
  DollarSign,
  Package,
  ShoppingCart,
  ArrowUpRight,
  ArrowDownRight,
  Crown,
  Clock,
  Loader2,
  Plus,
} from "lucide-react";
import { OnboardingChecklist } from "@/components/OnboardingChecklist";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "@/hooks/useSubscription";
import { useAuth } from "@/contexts/AuthContext";
import { useEmpresa, normalizeTipoEmpresa } from "@/hooks/useEmpresa";
import { getConfigForTipo, WIDGET_LABELS, type DashboardWidget } from "@/config/tipoEmpresaConfig";
import { PlanUsageCard } from "@/components/PlanUsageCard";
import { NearLimitAlert } from "@/components/NearLimitAlert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";

const tooltipStyle = {
  backgroundColor: '#fff',
  border: '1px solid hsl(214, 14%, 89%)',
  borderRadius: '10px',
  fontSize: '12px',
  boxShadow: '0 4px 16px -4px rgba(0,0,0,0.1)',
  color: 'hsl(220, 20%, 14%)',
};

const statusBadge = (status: string) => {
  const styles: Record<string, string> = {
    "recebido": "bg-primary/10 text-primary",
    "analise": "bg-blue-500/10 text-blue-600",
    "aguardando_aprovacao": "bg-warning/10 text-warning",
    "manutencao": "bg-purple-500/10 text-purple-600",
    "finalizado": "bg-success/10 text-success",
    "aberta": "bg-primary/10 text-primary",
    "pendente": "bg-warning/10 text-warning",
    "pago": "bg-success/10 text-success",
  };
  return styles[status] || "bg-muted text-muted-foreground";
};

const statusLabel: Record<string, string> = {
  recebido: "Recebido",
  analise: "Em Análise",
  aguardando_aprovacao: "Aguardando",
  manutencao: "Em Manutenção",
  finalizado: "Finalizado",
  aberta: "Aberta",
  pendente: "Pendente",
  pago: "Pago",
};

const iconComponents: Record<string, any> = {
  ClipboardList,
  Users,
  DollarSign,
  Package,
  ShoppingCart,
};

const gradients = [
  { gradient: "gradient-primary", glow: "glow-primary" },
  { gradient: "gradient-purple", glow: "glow-purple" },
  { gradient: "gradient-success", glow: "glow-success" },
  { gradient: "gradient-warning", glow: "glow-neon" },
];

// ─── Subscription Card ──────────────────────────────────────────────────────
const SubscriptionCard = () => {
  const { planoNome, status, diasRestantes, isTrial, isExpired, isNearExpiry, isLoading } = useSubscription();
  const navigate = useNavigate();
  if (isLoading || !status) return null;
  const totalTrialDays = 14;
  const progress = diasRestantes != null ? Math.max(0, Math.min(100, (diasRestantes / totalTrialDays) * 100)) : 0;
  const statusLabelMap: Record<string, string> = { teste_gratis: "Teste Gratuito", ativo: "Ativo", vencido: "Vencido", cancelado: "Cancelado" };
  const statusColor = isExpired ? "bg-destructive/10 text-destructive border-destructive/20" : isNearExpiry ? "bg-warning/10 text-warning border-warning/20" : "bg-success/10 text-success border-success/20";

  return (
    <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
      <CardContent className="py-4 px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Crown className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">Plano {planoNome || "—"}</span>
              <Badge variant="outline" className={statusColor}>{statusLabelMap[status] || status}</Badge>
            </div>
            <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {isExpired ? "Expirado" : `${diasRestantes} dia${diasRestantes !== 1 ? "s" : ""} restante${diasRestantes !== 1 ? "s" : ""}`}
              </span>
            </div>
          </div>
        </div>
        {isTrial && !isExpired && (
          <div className="flex items-center gap-3">
            <div className="w-32">
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1 text-right">{diasRestantes}/{totalTrialDays} dias</p>
            </div>
            <Button size="sm" onClick={() => navigate("/planos")} className="gap-1.5"><Crown className="h-3.5 w-3.5" />Escolher plano</Button>
          </div>
        )}
        {isExpired && <Button size="sm" variant="destructive" onClick={() => navigate("/planos")} className="gap-1.5"><Crown className="h-3.5 w-3.5" />Assinar agora</Button>}
      </CardContent>
    </Card>
  );
};

// ─── Dashboard ──────────────────────────────────────────────────────────────
const Dashboard = () => {
  const { isSuperAdmin, empresaId } = useAuth();
  const { data: empresa } = useEmpresa();
  const tipoEmpresa = normalizeTipoEmpresa((empresa as any)?.tipo_empresa);
  const config = getConfigForTipo(tipoEmpresa);
  const navigate = useNavigate();

  // ── Data queries ────────────────────────────────────────────────────────
  const { data: ordensAbertas = 0 } = useQuery({
    queryKey: ["dash_ordens_abertas", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { count } = await supabase.from("ordens_servico").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId).neq("status", "finalizado");
      return count || 0;
    },
  });

  const { data: totalClientes = 0 } = useQuery({
    queryKey: ["dash_clientes", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { count } = await supabase.from("clientes").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId);
      return count || 0;
    },
  });

  const { data: totalProdutos = 0 } = useQuery({
    queryKey: ["dash_produtos", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { count } = await supabase.from("produtos").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId);
      return count || 0;
    },
  });

  const { data: produtosAlerta = 0 } = useQuery({
    queryKey: ["dash_produtos_alerta", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("produtos").select("id, estoque, estoque_minimo").eq("empresa_id", empresaId);
      if (!data) return 0;
      return data.filter(p => (p.estoque ?? 0) <= (p.estoque_minimo ?? 5)).length;
    },
  });

  const { data: receitaMensal = 0 } = useQuery({
    queryKey: ["dash_receita", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const { data } = await supabase.from("vendas").select("total").eq("empresa_id", empresaId).gte("created_at", startOfMonth);
      if (!data) return 0;
      return data.reduce((sum, v) => sum + (Number(v.total) || 0), 0);
    },
  });

  const { data: vendasPendentes = 0 } = useQuery({
    queryKey: ["dash_vendas_pendentes", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { count } = await supabase.from("vendas").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId).eq("status", "pendente");
      return count || 0;
    },
  });

  const { data: recentOrders = [] } = useQuery({
    queryKey: ["dash_recent_orders", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("ordens_servico").select("numero, cliente_nome, equipamento, status, created_at").eq("empresa_id", empresaId).order("created_at", { ascending: false }).limit(5);
      return data || [];
    },
  });

  const { data: recentVendas = [] } = useQuery({
    queryKey: ["dash_recent_vendas", empresaId],
    enabled: !!empresaId && (tipoEmpresa === "comercio_varejo"),
    queryFn: async () => {
      const { data } = await supabase.from("vendas").select("numero, cliente_nome, total, status, created_at").eq("empresa_id", empresaId).order("created_at", { ascending: false }).limit(5);
      return data || [];
    },
  });

  const { data: statusData = [] } = useQuery({
    queryKey: ["dash_status_data", empresaId, tipoEmpresa],
    enabled: !!empresaId,
    queryFn: async () => {
      if (tipoEmpresa === "comercio_varejo") {
        const { data } = await supabase.from("vendas").select("status").eq("empresa_id", empresaId);
        if (!data) return [];
        const counts: Record<string, number> = {};
        data.forEach(o => { counts[o.status] = (counts[o.status] || 0) + 1; });
        const colors: Record<string, string> = { pendente: "hsl(38, 92%, 50%)", pago: "hsl(152, 55%, 42%)" };
        return Object.entries(counts).map(([status, value]) => ({ name: statusLabel[status] || status, value, color: colors[status] || "hsl(215, 12%, 48%)" }));
      }
      const { data } = await supabase.from("ordens_servico").select("status").eq("empresa_id", empresaId);
      if (!data) return [];
      const counts: Record<string, number> = {};
      data.forEach(o => { counts[o.status] = (counts[o.status] || 0) + 1; });
      const colors: Record<string, string> = { recebido: "hsl(175, 80%, 40%)", analise: "hsl(210, 80%, 52%)", aguardando_aprovacao: "hsl(38, 92%, 50%)", manutencao: "hsl(270, 60%, 55%)", finalizado: "hsl(152, 55%, 42%)", aberta: "hsl(175, 80%, 40%)" };
      return Object.entries(counts).map(([status, value]) => ({ name: statusLabel[status] || status, value, color: colors[status] || "hsl(215, 12%, 48%)" }));
    },
  });

  const { data: monthlyData = [] } = useQuery({
    queryKey: ["dash_monthly", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
      const now = new Date();
      const result = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const start = d.toISOString();
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).toISOString();
        const [ordensRes, vendasRes] = await Promise.all([
          supabase.from("ordens_servico").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId).gte("created_at", start).lt("created_at", end),
          supabase.from("vendas").select("total").eq("empresa_id", empresaId).gte("created_at", start).lt("created_at", end),
        ]);
        const receita = (vendasRes.data || []).reduce((s, v) => s + (Number(v.total) || 0), 0);
        result.push({ name: months[d.getMonth()], ordens: ordensRes.count || 0, vendas_count: vendasRes.data?.length || 0, receita });
      }
      return result;
    },
  });

  // ── Build stat cards from config ──────────────────────────────────────
  const widgetValueMap: Record<DashboardWidget, { value: string; change: string; trend: "up" | "down" }> = {
    ordens_abertas: { value: String(ordensAbertas), change: "", trend: "up" },
    clientes_ativos: { value: String(totalClientes), change: "", trend: "up" },
    receita_mensal: { value: `R$ ${receitaMensal.toLocaleString("pt-BR")}`, change: "", trend: "up" },
    produtos_estoque: { value: String(totalProdutos), change: produtosAlerta > 0 ? `${produtosAlerta} em alerta` : "", trend: produtosAlerta > 0 ? "down" : "up" },
    vendas_pendentes: { value: String(vendasPendentes), change: "", trend: "up" },
    atendimentos_abertos: { value: String(ordensAbertas), change: "", trend: "up" },
    demandas_abertas: { value: String(ordensAbertas), change: "", trend: "up" },
    matriculas_ativas: { value: String(ordensAbertas), change: "", trend: "up" },
  };

  const stats = config.dashboardWidgets.map((widgetKey, idx) => {
    const label = WIDGET_LABELS[widgetKey];
    const data = widgetValueMap[widgetKey];
    const IconComp = iconComponents[label.icon] || ClipboardList;
    const grad = gradients[idx % gradients.length];
    return { title: label.title, icon: IconComp, ...data, ...grad };
  });

  // ── Recent items (adaptive) ──────────────────────────────────────────
  const recentItems = tipoEmpresa === "comercio_varejo" ? recentVendas : recentOrders;
  const columns = config.recentTableColumns;

  const getCellValue = (item: any, key: string) => {
    if (key === "created_at") return new Date(item[key]).toLocaleDateString("pt-BR");
    if (key === "status") return null; // rendered specially
    if (key === "total") return `R$ ${Number(item[key] || 0).toLocaleString("pt-BR")}`;
    return item[key] || "—";
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">{config.subtitulo} — Visão geral</p>
        </div>
        <Button onClick={() => navigate(config.fluxoPrincipalRota)} className="gap-2">
          <Plus className="h-4 w-4" />
          {config.fluxoPrincipalLabel}
        </Button>
      </div>

      {!isSuperAdmin && <OnboardingChecklist />}
      {!isSuperAdmin && <SubscriptionCard />}
      {!isSuperAdmin && <NearLimitAlert />}
      {!isSuperAdmin && <PlanUsageCard />}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat) => (
          <Card key={stat.title} className="glass-card-hover overflow-hidden group">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{stat.title}</p>
                  <p className="text-3xl font-bold font-mono tracking-tight text-foreground">{stat.value}</p>
                  {stat.change && (
                    <div className="flex items-center gap-1">
                      {stat.trend === "up" ? <ArrowUpRight className="h-3 w-3 text-success" /> : <ArrowDownRight className="h-3 w-3 text-warning" />}
                      <p className={`text-[11px] font-medium ${stat.trend === "up" ? "text-success" : "text-warning"}`}>{stat.change}</p>
                    </div>
                  )}
                </div>
                <div className={`p-3 rounded-xl ${stat.gradient} ${stat.glow} transition-all duration-300 group-hover:scale-110`}>
                  <stat.icon className="h-5 w-5 text-card" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="glass-card lg:col-span-2">
          <CardHeader className="pb-2 px-5 pt-5">
            <CardTitle className="text-sm font-semibold text-foreground">{config.chartLabel}</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="h-72">
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} barCategoryGap="20%">
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(175, 80%, 40%)" stopOpacity={1} />
                        <stop offset="100%" stopColor="hsl(190, 90%, 45%)" stopOpacity={0.7} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 14%, 92%)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'hsl(210, 14%, 95%)' }} />
                    <Bar dataKey={config.chartDataKey} fill="url(#barGradient)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Sem dados ainda</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2 px-5 pt-5">
            <CardTitle className="text-sm font-semibold text-foreground">{config.pieChartTitle}</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            {statusData.length > 0 ? (
              <>
                <div className="h-56 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value" strokeWidth={0}>
                        {statusData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  {statusData.map((item) => (
                    <div key={item.name} className="flex items-center gap-2.5 text-xs">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-muted-foreground">{item.name}</span>
                      <span className="font-mono font-bold ml-auto text-foreground">{item.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-56 flex items-center justify-center text-muted-foreground text-sm">Sem dados ainda</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Revenue Chart */}
      <Card className="glass-card">
        <CardHeader className="pb-2 px-5 pt-5">
          <CardTitle className="text-sm font-semibold text-foreground">Receita Mensal (R$)</CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <div className="h-56">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(152, 55%, 42%)" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="hsl(152, 55%, 42%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 14%, 92%)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [`R$ ${value.toLocaleString()}`, 'Receita']} />
                  <Area type="monotone" dataKey="receita" stroke="hsl(152, 55%, 42%)" strokeWidth={2.5} fill="url(#areaGradient)" dot={{ fill: 'hsl(152, 55%, 42%)', r: 4, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6, strokeWidth: 2, stroke: 'hsl(152, 55%, 42%)', fill: '#fff' }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Sem dados ainda</div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Items (adaptive) */}
      <Card className="glass-card">
        <CardHeader className="pb-3 px-5 pt-5">
          <CardTitle className="text-sm font-semibold text-foreground">{config.recentTableTitle}</CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {columns.map(col => (
                    <th key={col.key} className="text-left py-3 px-3 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">{col.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentItems.length > 0 ? recentItems.map((item: any, idx: number) => (
                  <tr key={idx} className="border-b border-border/50 hover:bg-muted/40 transition-colors">
                    {columns.map(col => (
                      <td key={col.key} className={`py-3 px-3 ${col.key === "numero" ? "font-mono text-xs font-bold text-primary" : col.key === "created_at" ? "text-muted-foreground font-mono text-xs" : col.key === "cliente_nome" ? "font-medium text-foreground" : "text-muted-foreground"}`}>
                        {col.key === "status" ? (
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-semibold ${statusBadge(item.status)}`}>
                            {statusLabel[item.status] || item.status}
                          </span>
                        ) : getCellValue(item, col.key)}
                      </td>
                    ))}
                  </tr>
                )) : (
                  <tr><td colSpan={columns.length} className="py-8 text-center text-muted-foreground">Nenhum registro ainda.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
