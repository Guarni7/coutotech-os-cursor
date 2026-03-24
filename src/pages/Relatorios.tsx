import { useState } from "react";
import { BarChart3, DollarSign, ClipboardList, Users, Package, Download, TrendingUp, TrendingDown, Truck, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from "recharts";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const tooltipStyle = {
  backgroundColor: '#fff',
  border: '1px solid hsl(214, 14%, 89%)',
  borderRadius: '8px',
  fontSize: '12px',
  boxShadow: '0 4px 16px -4px rgba(0,0,0,0.1)',
  color: 'hsl(220, 20%, 14%)',
};

const statusColors: Record<string, string> = {
  aberta: "hsl(175, 80%, 42%)",
  recebido: "hsl(175, 80%, 42%)",
  analise: "hsl(210, 80%, 52%)",
  aguardando_aprovacao: "hsl(38, 92%, 50%)",
  manutencao: "hsl(270, 60%, 55%)",
  finalizado: "hsl(152, 60%, 42%)",
};

const statusLabel: Record<string, string> = {
  aberta: "Aberta",
  recebido: "Recebido",
  analise: "Em Análise",
  aguardando_aprovacao: "Aguardando",
  manutencao: "Em Manutenção",
  finalizado: "Finalizada",
};

const Relatorios = () => {
  const { empresaId } = useAuth();
  const [periodoInicio, setPeriodoInicio] = useState(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 6);
    return d.toISOString().split("T")[0];
  });
  const [periodoFim, setPeriodoFim] = useState(() => new Date().toISOString().split("T")[0]);

  // Summary cards
  const { data: receitaTotal = 0 } = useQuery({
    queryKey: ["rel_receita", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("vendas").select("total").eq("empresa_id", empresaId);
      return data?.reduce((s, v) => s + (Number(v.total) || 0), 0) || 0;
    },
  });

  const { data: despesaTotal = 0 } = useQuery({
    queryKey: ["rel_despesa", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("movimentacoes_financeiras" as any).select("valor").eq("empresa_id", empresaId).eq("tipo", "despesa");
      return (data as any[])?.reduce((s: number, v: any) => s + (Number(v.valor) || 0), 0) || 0;
    },
  });

  const { data: totalOS = 0 } = useQuery({
    queryKey: ["rel_total_os", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { count } = await supabase.from("ordens_servico").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId);
      return count || 0;
    },
  });

  const { data: totalClientes = 0 } = useQuery({
    queryKey: ["rel_clientes", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { count } = await supabase.from("clientes").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId);
      return count || 0;
    },
  });

  // OS por status
  const { data: ordensPorStatus = [] } = useQuery({
    queryKey: ["rel_os_status", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("ordens_servico").select("status").eq("empresa_id", empresaId);
      if (!data) return [];
      const counts: Record<string, number> = {};
      data.forEach(o => { counts[o.status] = (counts[o.status] || 0) + 1; });
      return Object.entries(counts).map(([status, value]) => ({
        name: statusLabel[status] || status, value,
        color: statusColors[status] || "hsl(220, 10%, 50%)",
      }));
    },
  });

  // Monthly data (last 6 months)
  const { data: monthlyData = [] } = useQuery({
    queryKey: ["rel_monthly", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
      const now = new Date();
      const result = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const start = d.toISOString();
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).toISOString();
        const [ordensRes, vendasRes, despesasRes] = await Promise.all([
          supabase.from("ordens_servico").select("*", { count: "exact", head: true }).eq("empresa_id", empresaId).gte("created_at", start).lt("created_at", end),
          supabase.from("vendas").select("total").eq("empresa_id", empresaId).gte("created_at", start).lt("created_at", end),
          supabase.from("movimentacoes_financeiras" as any).select("valor").eq("empresa_id", empresaId).eq("tipo", "despesa").gte("data", start).lt("data", end),
        ]);
        const receita = (vendasRes.data || []).reduce((s, v) => s + (Number(v.total) || 0), 0);
        const despesa = ((despesasRes.data || []) as any[]).reduce((s: number, v: any) => s + (Number(v.valor) || 0), 0);
        result.push({ mes: months[d.getMonth()], os: ordensRes.count || 0, receita, despesa, lucro: receita - despesa });
      }
      return result;
    },
  });

  // Compras por fornecedor
  const { data: comprasPorFornecedor = [] } = useQuery({
    queryKey: ["rel_compras_fornecedor", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("entradas_estoque" as any)
        .select("valor_compra, fornecedores:fornecedor_id(nome)")
        .eq("empresa_id", empresaId);
      if (!data) return [];
      const map: Record<string, number> = {};
      (data as any[]).forEach((e: any) => {
        const nome = e.fornecedores?.nome || "Sem fornecedor";
        map[nome] = (map[nome] || 0) + (Number(e.valor_compra) || 0);
      });
      return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([fornecedor, total]) => ({ fornecedor, total }));
    },
  });

  // Movimentação de estoque
  const { data: movimentacaoEstoque = [] } = useQuery({
    queryKey: ["rel_mov_estoque", empresaId, periodoInicio, periodoFim],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("entradas_estoque" as any)
        .select("quantidade, valor_compra, data_compra, produtos:produto_id(nome, codigo)")
        .eq("empresa_id", empresaId)
        .gte("data_compra", periodoInicio)
        .lte("data_compra", periodoFim)
        .order("data_compra", { ascending: false });
      return (data as any[]) || [];
    },
  });

  // Produtos com estoque baixo
  const { data: produtosBaixoEstoque = [] } = useQuery({
    queryKey: ["rel_produtos_baixo", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("produtos").select("codigo, nome, estoque, estoque_minimo, preco_venda").eq("empresa_id", empresaId);
      if (!data) return [];
      return data.filter(p => (p.estoque ?? 0) <= (p.estoque_minimo ?? 5)).map(p => ({
        codigo: p.codigo || "—", nome: p.nome, estoque: p.estoque ?? 0,
        minimo: p.estoque_minimo ?? 5, precoVenda: Number(p.preco_venda) || 0,
      }));
    },
  });

  // Serviços mais realizados
  const { data: servicosMaisRealizados = [] } = useQuery({
    queryKey: ["rel_servicos_top", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("os_servicos").select("nome");
      if (!data) return [];
      const counts: Record<string, number> = {};
      data.forEach(s => { counts[s.nome] = (counts[s.nome] || 0) + 1; });
      return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([servico, qtd]) => ({ servico, qtd }));
    },
  });

  // Produtos usados em OS
  const { data: produtosUsadosOS = [] } = useQuery({
    queryKey: ["rel_produtos_os", empresaId],
    enabled: !!empresaId,
    queryFn: async () => {
      const { data } = await supabase.from("os_produtos").select("nome, quantidade, preco_unitario");
      if (!data) return [];
      const map: Record<string, { qtd: number; valor: number }> = {};
      data.forEach(p => {
        if (!map[p.nome]) map[p.nome] = { qtd: 0, valor: 0 };
        map[p.nome].qtd += p.quantidade || 1;
        map[p.nome].valor += (p.preco_unitario || 0) * (p.quantidade || 1);
      });
      return Object.entries(map).sort((a, b) => b[1].qtd - a[1].qtd).slice(0, 10).map(([nome, d]) => ({ nome, ...d }));
    },
  });

  const lucroTotal = receitaTotal - despesaTotal;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary"><BarChart3 className="h-5 w-5" /></div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Relatórios</h1>
            <p className="text-sm text-muted-foreground">Relatórios financeiros, operacionais e de estoque</p>
          </div>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { icon: TrendingUp, label: "Receita Total", value: `R$ ${receitaTotal.toLocaleString("pt-BR")}`, color: "text-success" },
          { icon: TrendingDown, label: "Despesas Total", value: `R$ ${despesaTotal.toLocaleString("pt-BR")}`, color: "text-destructive" },
          { icon: DollarSign, label: "Lucro", value: `R$ ${lucroTotal.toLocaleString("pt-BR")}`, color: lucroTotal >= 0 ? "text-success" : "text-destructive" },
          { icon: ClipboardList, label: "Total de OS", value: String(totalOS), color: "text-primary" },
          { icon: Users, label: "Clientes", value: String(totalClientes), color: "text-info" },
        ].map(s => (
          <Card key={s.label} className="glass-card">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">{s.label}</p>
                  <p className={`text-xl font-bold font-mono mt-1 ${s.color}`}>{s.value}</p>
                </div>
                <div className="p-1.5 rounded-md bg-muted/50"><s.icon className="h-4 w-4 text-muted-foreground" /></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="financeiro">
        <TabsList className="bg-secondary/50 h-8 flex-wrap">
          <TabsTrigger value="financeiro" className="text-xs h-6">Financeiro</TabsTrigger>
          <TabsTrigger value="ordens" className="text-xs h-6">Ordens</TabsTrigger>
          <TabsTrigger value="fornecedores" className="text-xs h-6">Fornecedores</TabsTrigger>
          <TabsTrigger value="estoque" className="text-xs h-6">Estoque</TabsTrigger>
          <TabsTrigger value="produtos" className="text-xs h-6">Produtos</TabsTrigger>
          <TabsTrigger value="servicos" className="text-xs h-6">Serviços</TabsTrigger>
        </TabsList>

        <TabsContent value="financeiro" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="glass-card">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Receita vs Despesa Mensal (R$)</CardTitle></CardHeader>
              <CardContent>
                <div className="h-64">
                  {monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 14%, 92%)" vertical={false} />
                        <XAxis dataKey="mes" tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="receita" name="Receita" fill="hsl(152, 60%, 42%)" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="despesa" name="Despesa" fill="hsl(0, 70%, 55%)" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Sem dados ainda</div>}
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Evolução do Lucro</CardTitle></CardHeader>
              <CardContent>
                <div className="h-64">
                  {monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 14%, 92%)" vertical={false} />
                        <XAxis dataKey="mes" tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`R$ ${v.toLocaleString()}`, 'Lucro']} />
                        <Line type="monotone" dataKey="lucro" stroke="hsl(175, 80%, 42%)" strokeWidth={2} dot={{ fill: 'hsl(175, 80%, 42%)', r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Sem dados ainda</div>}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="ordens" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="glass-card">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">OS por Status</CardTitle></CardHeader>
              <CardContent>
                {ordensPorStatus.length > 0 ? (
                  <>
                    <div className="h-64 flex items-center justify-center">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={ordensPorStatus} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value" strokeWidth={0}>
                            {ordensPorStatus.map((e, i) => <Cell key={i} fill={e.color} />)}
                          </Pie>
                          <Tooltip contentStyle={tooltipStyle} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {ordensPorStatus.map(item => (
                        <div key={item.name} className="flex items-center gap-2 text-xs">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="text-muted-foreground">{item.name}</span>
                          <span className="font-mono font-medium ml-auto">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">Sem ordens ainda</div>}
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">OS por Mês</CardTitle></CardHeader>
              <CardContent>
                <div className="h-64">
                  {monthlyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 14%, 92%)" vertical={false} />
                        <XAxis dataKey="mes" tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="os" name="Ordens" fill="hsl(175, 80%, 42%)" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Sem dados ainda</div>}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="fornecedores" className="mt-4">
          <Card className="glass-card">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Compras por Fornecedor</CardTitle></CardHeader>
            <CardContent>
              <div className="h-72">
                {comprasPorFornecedor.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comprasPorFornecedor} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 14%, 92%)" vertical={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} />
                      <YAxis dataKey="fornecedor" type="category" tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} width={140} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`R$ ${v.toFixed(2)}`, 'Total']} />
                      <Bar dataKey="total" name="Total" fill="hsl(270, 60%, 55%)" radius={[0, 3, 3, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Nenhuma compra registrada</div>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="estoque" className="space-y-4 mt-4">
          <div className="flex gap-3 items-end flex-wrap">
            <div className="space-y-1"><Label className="text-xs">De</Label><Input type="date" className="h-8 text-xs w-36" value={periodoInicio} onChange={e => setPeriodoInicio(e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-xs">Até</Label><Input type="date" className="h-8 text-xs w-36" value={periodoFim} onChange={e => setPeriodoFim(e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="glass-card">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Movimentação de Estoque (Entradas)</CardTitle></CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border/50">
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Data</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Produto</th>
                      <th className="text-center py-2 px-3 text-xs font-medium text-muted-foreground">Qtd</th>
                      <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Valor</th>
                    </tr></thead>
                    <tbody>
                      {movimentacaoEstoque.length > 0 ? movimentacaoEstoque.map((m: any, i: number) => (
                        <tr key={i} className="border-b border-border/30">
                          <td className="py-2 px-3 text-xs font-mono">{new Date(m.data_compra).toLocaleDateString("pt-BR")}</td>
                          <td className="py-2 px-3">{m.produtos?.nome || "—"}</td>
                          <td className="py-2 px-3 text-center font-mono">{m.quantidade}</td>
                          <td className="py-2 px-3 text-right font-mono text-xs">R$ {Number(m.valor_compra).toFixed(2)}</td>
                        </tr>
                      )) : <tr><td colSpan={4} className="py-6 text-center text-muted-foreground text-sm">Nenhuma movimentação no período</td></tr>}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Produtos com Estoque Mínimo</CardTitle></CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-border/50">
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Código</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Produto</th>
                      <th className="text-center py-2 px-3 text-xs font-medium text-muted-foreground">Estoque</th>
                      <th className="text-center py-2 px-3 text-xs font-medium text-muted-foreground">Mínimo</th>
                    </tr></thead>
                    <tbody>
                      {produtosBaixoEstoque.length > 0 ? produtosBaixoEstoque.map(p => (
                        <tr key={p.codigo + p.nome} className="border-b border-border/30">
                          <td className="py-2 px-3 font-mono text-xs text-primary">{p.codigo}</td>
                          <td className="py-2 px-3">{p.nome}</td>
                          <td className={`py-2 px-3 text-center font-mono font-medium ${p.estoque === 0 ? 'text-destructive' : 'text-warning'}`}>{p.estoque}</td>
                          <td className="py-2 px-3 text-center font-mono text-xs text-muted-foreground">{p.minimo}</td>
                        </tr>
                      )) : <tr><td colSpan={4} className="py-6 text-center text-muted-foreground text-sm">Nenhum produto com estoque baixo</td></tr>}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="produtos" className="mt-4">
          <Card className="glass-card">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Produtos Utilizados em Ordens de Serviço</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-border/50">
                    <th className="text-left py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Produto</th>
                    <th className="text-center py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Qtd Utilizada</th>
                    <th className="text-right py-3 px-4 text-xs font-medium text-muted-foreground uppercase">Valor Total</th>
                  </tr></thead>
                  <tbody>
                    {produtosUsadosOS.length > 0 ? produtosUsadosOS.map(p => (
                      <tr key={p.nome} className="border-b border-border/30 hover:bg-muted/30">
                        <td className="py-3 px-4 font-medium">{p.nome}</td>
                        <td className="py-3 px-4 text-center font-mono">{p.qtd}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs">R$ {p.valor.toFixed(2)}</td>
                      </tr>
                    )) : <tr><td colSpan={3} className="py-8 text-center text-muted-foreground">Nenhum produto utilizado em OS</td></tr>}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="servicos" className="mt-4">
          <Card className="glass-card">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Serviços Mais Realizados</CardTitle></CardHeader>
            <CardContent>
              <div className="h-64">
                {servicosMaisRealizados.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={servicosMaisRealizados} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 14%, 92%)" vertical={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} />
                      <YAxis dataKey="servico" type="category" tick={{ fontSize: 11, fill: 'hsl(215, 12%, 48%)' }} width={120} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="qtd" name="Realizados" fill="hsl(210, 80%, 52%)" radius={[0, 3, 3, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <div className="h-full flex items-center justify-center text-muted-foreground text-sm">Sem serviços realizados ainda</div>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Relatorios;
