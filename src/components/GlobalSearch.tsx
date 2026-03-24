import { useState, useEffect, useRef, useCallback } from "react";
import { Search, ClipboardList, Users, Package, Wrench, ShoppingCart, Truck, X, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

interface SearchResult {
  id: string;
  type: "os" | "cliente" | "produto" | "servico" | "venda" | "fornecedor";
  title: string;
  subtitle: string;
}

const typeConfig = {
  os: { icon: ClipboardList, label: "OS", route: "/ordens", color: "text-primary" },
  cliente: { icon: Users, label: "Cliente", route: "/clientes", color: "text-blue-500" },
  produto: { icon: Package, label: "Produto", route: "/produtos", color: "text-amber-500" },
  servico: { icon: Wrench, label: "Serviço", route: "/servicos", color: "text-cyan-500" },
  venda: { icon: ShoppingCart, label: "Venda", route: "/vendas", color: "text-emerald-500" },
  fornecedor: { icon: Truck, label: "Fornecedor", route: "/fornecedores", color: "text-violet-500" },
};

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const { empresaId } = useAuth();
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const listRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Ctrl+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // Search when query changes
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults([]);
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchAll(query.trim()), 300);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, empresaId]);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [results]);

  const searchAll = async (term: string) => {
    setLoading(true);
    const t = `%${term}%`;
    const all: SearchResult[] = [];

    let osQuery = supabase
      .from("ordens_servico")
      .select("id,numero,cliente_nome,equipamento,defeito,tecnico,cliente_telefone")
      .or(`numero.ilike.${t},cliente_nome.ilike.${t},equipamento.ilike.${t},defeito.ilike.${t},tecnico.ilike.${t},cliente_telefone.ilike.${t}`)
      .limit(5);
    let clientesQuery = supabase
      .from("clientes")
      .select("id,nome,cpf_cnpj,telefone,email")
      .or(`nome.ilike.${t},cpf_cnpj.ilike.${t},telefone.ilike.${t},email.ilike.${t}`)
      .limit(5);
    let produtosQuery = supabase
      .from("produtos")
      .select("id,nome,codigo,categoria")
      .or(`nome.ilike.${t},codigo.ilike.${t},categoria.ilike.${t}`)
      .limit(5);
    let servicosQuery = supabase
      .from("servicos")
      .select("id,nome,descricao")
      .or(`nome.ilike.${t},descricao.ilike.${t}`)
      .limit(5);
    let vendasQuery = supabase
      .from("vendas")
      .select("id,numero,cliente_nome")
      .or(`numero.ilike.${t},cliente_nome.ilike.${t}`)
      .limit(5);
    let fornecedoresQuery = supabase
      .from("fornecedores")
      .select("id,nome,categoria,contato")
      .or(`nome.ilike.${t},categoria.ilike.${t},contato.ilike.${t}`)
      .limit(5);

    if (empresaId) {
      osQuery = osQuery.eq("empresa_id", empresaId);
      clientesQuery = clientesQuery.eq("empresa_id", empresaId);
      produtosQuery = produtosQuery.eq("empresa_id", empresaId);
      servicosQuery = servicosQuery.eq("empresa_id", empresaId);
      vendasQuery = vendasQuery.eq("empresa_id", empresaId);
      fornecedoresQuery = fornecedoresQuery.eq("empresa_id", empresaId);
    }

    const settled = await Promise.allSettled([
      osQuery, clientesQuery, produtosQuery, servicosQuery, vendasQuery, fornecedoresQuery,
    ]);

    const [os, clientes, produtos, servicos, vendas, fornecedores] = settled.map((r) =>
      r.status === "fulfilled" ? r.value : { data: null }
    );

    if (os.data) os.data.forEach(o => all.push({ id: o.id, type: "os", title: `${o.numero} — ${o.cliente_nome}`, subtitle: o.equipamento }));
    if (clientes.data) clientes.data.forEach(c => all.push({ id: c.id, type: "cliente", title: c.nome, subtitle: [c.telefone, c.email].filter(Boolean).join(" · ") || "" }));
    if (produtos.data) produtos.data.forEach(p => all.push({ id: p.id, type: "produto", title: p.nome, subtitle: [p.codigo, p.categoria].filter(Boolean).join(" · ") || "" }));
    if (servicos.data) servicos.data.forEach(s => all.push({ id: s.id, type: "servico", title: s.nome, subtitle: s.descricao || "" }));
    if (vendas.data) vendas.data.forEach(v => all.push({ id: v.id, type: "venda", title: `${v.numero} — ${v.cliente_nome}`, subtitle: "" }));
    if (fornecedores.data) fornecedores.data.forEach(f => all.push({ id: f.id, type: "fornecedor", title: f.nome, subtitle: [f.categoria, f.contato].filter(Boolean).join(" · ") || "" }));

    setResults(all);
    setLoading(false);
  };

  const handleSelect = useCallback((r: SearchResult) => {
    const cfg = typeConfig[r.type];

    // Pass id + timestamp to force useEffect re-trigger even on same-route nav
    const params = new URLSearchParams();
    params.set("id", r.id);
    params.set("_t", Date.now().toString());

    navigate(`${cfg.route}?${params.toString()}`);
    setQuery("");
    setOpen(false);
  }, [navigate]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) {
      if (e.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : 0));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : results.length - 1));
        break;
      case "Enter":
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < results.length) {
          handleSelect(results[selectedIndex]);
        } else if (results.length > 0) {
          handleSelect(results[0]);
        }
        break;
      case "Escape":
        setOpen(false);
        inputRef.current?.blur();
        break;
    }
  };

  // Scroll selected item into view
  useEffect(() => {
    if (selectedIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll("[data-search-item]");
      items[selectedIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex]);

  const clear = () => { setQuery(""); setResults([]); setOpen(false); };

  return (
    <div ref={ref} className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
      <Input
        ref={inputRef}
        placeholder="Buscar no sistema... (Ctrl+K)"
        className="h-9 w-72 pl-9 pr-8 text-sm bg-muted/50 border-border rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all"
        value={query}
        onChange={e => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => { if (query.length >= 2) setOpen(true); }}
        onKeyDown={handleKeyDown}
      />
      {query && (
        <button onClick={clear} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && query.length >= 2 && (
        <div ref={listRef} className="absolute top-full mt-1 left-0 w-96 max-h-80 overflow-y-auto rounded-lg border bg-popover shadow-lg z-50">
          {loading && <p className="text-xs text-muted-foreground text-center py-4">Buscando...</p>}
          {!loading && results.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Nenhum resultado encontrado</p>}
          {!loading && results.map((r, idx) => {
            const cfg = typeConfig[r.type];
            const Icon = cfg.icon;
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={`${r.type}-${r.id}`}
                data-search-item
                className={cn(
                  "w-full text-left flex items-center gap-3 px-3 py-2.5 hover:bg-accent transition-colors border-b border-border/30 last:border-0 cursor-pointer",
                  isSelected && "bg-accent"
                )}
                onClick={() => handleSelect(r)}
                onMouseEnter={() => setSelectedIndex(idx)}
              >
                <Icon className={cn("h-4 w-4 shrink-0", cfg.color)} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{r.title}</p>
                  {r.subtitle && <p className="text-[11px] text-muted-foreground truncate">{r.subtitle}</p>}
                </div>
                <span className={cn(
                  "text-[10px] shrink-0 px-1.5 py-0.5 rounded font-medium",
                  "bg-muted text-muted-foreground"
                )}>{cfg.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
