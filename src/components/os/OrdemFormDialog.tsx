import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Autocomplete } from "@/components/ui/autocomplete";
import { useClientes, useProdutos, useServicos } from "@/hooks/useOrdensData";
import { useAuth } from "@/contexts/AuthContext";
import { Plus, X } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { NovoServicoRapidoDialog } from "./NovoServicoRapidoDialog";
import { NovoProdutoRapidoDialog } from "./NovoProdutoRapidoDialog";

interface OsServicoItem { servico_id?: string; nome: string; preco: number }
interface OsProdutoItem { produto_id?: string; nome: string; quantidade: number; preco_unitario: number }

interface FormData {
  cliente_id?: string;
  cliente_nome: string;
  cliente_telefone: string;
  equipamento: string;
  marca: string;
  modelo: string;
  numero_serie: string;
  acessorios: string;
  senha_equipamento: string;
  defeito: string;
  diagnostico: string;
  observacoes: string;
  tecnico: string;
  previsao: string;
  desconto_tipo: "valor" | "percentual";
  desconto_valor: number;
  termo_garantia: string;
  status: string;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (form: FormData, servicos: OsServicoItem[], produtos: OsProdutoItem[]) => void;
  initialData?: Tables<"ordens_servico"> | null;
  initialServicos?: OsServicoItem[];
  initialProdutos?: OsProdutoItem[];
  isSubmitting?: boolean;
}

const defaultGarantia = "Garantia de 90 dias para o serviço realizado, conforme previsto no Código de Defesa do Consumidor. A garantia não cobre mau uso, quedas, líquidos ou intervenção de terceiros.";

const statusOptions = [
  { value: "recebido", label: "Recebido" },
  { value: "analise", label: "Em Análise" },
  { value: "aguardando_aprovacao", label: "Aguardando Aprovação" },
  { value: "manutencao", label: "Em Manutenção" },
  { value: "finalizado", label: "Finalizado" },
];

const emptyForm: FormData = {
  cliente_nome: "", cliente_telefone: "", equipamento: "", marca: "", modelo: "",
  numero_serie: "", acessorios: "", senha_equipamento: "",
  defeito: "", diagnostico: "", observacoes: "", tecnico: "", previsao: "",
  desconto_tipo: "valor", desconto_valor: 0,
  termo_garantia: defaultGarantia,
  status: "recebido",
};

export function OrdemFormDialog({ open, onOpenChange, onSave, initialData, initialServicos, initialProdutos, isSubmitting }: Props) {
  const [form, setForm] = useState<FormData>(emptyForm);
  const [clienteSearch, setClienteSearch] = useState("");
  const [servicos, setServicos] = useState<OsServicoItem[]>([]);
  const [produtos, setProdutos] = useState<OsProdutoItem[]>([]);
  const [servicoSearch, setServicoSearch] = useState("");
  const [produtoSearch, setProdutoSearch] = useState("");
  const [novoServicoOpen, setNovoServicoOpen] = useState(false);
  const [novoProdutoOpen, setNovoProdutoOpen] = useState(false);

  const isEdit = !!initialData;
  const { empresaId } = useAuth();

  const { data: clientesList } = useClientes(clienteSearch, empresaId);
  const { data: servicosList } = useServicos(servicoSearch, empresaId);
  const { data: produtosList } = useProdutos(produtoSearch, empresaId);

  useEffect(() => {
    if (initialData) {
      const d = initialData as any;
      setForm({
        cliente_id: initialData.cliente_id || undefined,
        cliente_nome: initialData.cliente_nome,
        cliente_telefone: initialData.cliente_telefone || "",
        equipamento: initialData.equipamento,
        marca: initialData.marca || "",
        modelo: initialData.modelo || "",
        numero_serie: d.numero_serie || "",
        acessorios: d.acessorios || "",
        senha_equipamento: d.senha_equipamento || "",
        defeito: initialData.defeito,
        diagnostico: d.diagnostico || "",
        observacoes: initialData.observacoes || "",
        tecnico: initialData.tecnico || "",
        previsao: initialData.previsao ? initialData.previsao.split("T")[0] : "",
        desconto_tipo: (d.desconto_tipo as "valor" | "percentual") || "valor",
        desconto_valor: d.desconto_valor || 0,
        termo_garantia: d.termo_garantia || defaultGarantia,
        status: initialData.status || "recebido",
      });
      setClienteSearch(initialData.cliente_nome);
      setServicos(initialServicos || []);
      setProdutos(initialProdutos || []);
    } else {
      setForm(emptyForm);
      setClienteSearch("");
      setServicos([]);
      setProdutos([]);
    }
  }, [initialData, initialServicos, initialProdutos, open]);

  const set = (k: keyof FormData, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form, servicos, produtos);
  };

  const addServico = (item: { id: string; label: string; sublabel?: string }) => {
    const svc = servicosList?.find((s) => s.id === item.id);
    setServicos((prev) => [...prev, { servico_id: item.id, nome: item.label, preco: svc?.preco || 0 }]);
    setServicoSearch("");
  };

  const addProduto = (item: { id: string; label: string; sublabel?: string }) => {
    const prod = produtosList?.find((p) => p.id === item.id);
    setProdutos((prev) => [...prev, { produto_id: item.id, nome: item.label, quantidade: 1, preco_unitario: prod?.preco_venda || 0 }]);
    setProdutoSearch("");
  };

  const subtotal = servicos.reduce((s, i) => s + i.preco, 0) + produtos.reduce((s, i) => s + i.preco_unitario * i.quantidade, 0);
  const descontoCalc = form.desconto_tipo === "percentual"
    ? subtotal * (form.desconto_valor / 100)
    : form.desconto_valor;
  const valorTotal = Math.max(0, subtotal - descontoCalc);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar Ordem de Serviço" : "Nova Ordem de Serviço"}</DialogTitle>
          <DialogDescription>{isEdit ? "Atualize os dados da OS." : "Preencha os dados. Busque clientes, serviços e produtos cadastrados."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Cliente */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Cliente</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Nome do cliente</Label>
                <Autocomplete
                  placeholder="Buscar cliente..."
                  value={clienteSearch}
                  onChange={(v) => { setClienteSearch(v); set("cliente_nome", v); set("cliente_id", ""); }}
                  items={(clientesList || []).map((c) => ({ id: c.id, label: c.nome, sublabel: c.telefone || c.cpf_cnpj || undefined }))}
                  onSelect={(item) => {
                    const c = clientesList?.find((x) => x.id === item.id);
                    if (c) {
                      setClienteSearch(c.nome);
                      setForm((p) => ({ ...p, cliente_id: c.id, cliente_nome: c.nome, cliente_telefone: c.telefone || "" }));
                    }
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Telefone</Label>
                <Input value={form.cliente_telefone} onChange={(e) => set("cliente_telefone", e.target.value)} />
              </div>
            </div>
          </div>

          {/* Equipamento */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Equipamento</h4>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5"><Label>Equipamento</Label><Input value={form.equipamento} onChange={(e) => set("equipamento", e.target.value)} required /></div>
              <div className="space-y-1.5"><Label>Marca</Label><Input value={form.marca} onChange={(e) => set("marca", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Modelo</Label><Input value={form.modelo} onChange={(e) => set("modelo", e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-3">
              <div className="space-y-1.5"><Label>Nº de Série</Label><Input value={form.numero_serie} onChange={(e) => set("numero_serie", e.target.value)} placeholder="S/N" /></div>
              <div className="space-y-1.5"><Label>Acessórios Recebidos</Label><Input value={form.acessorios} onChange={(e) => set("acessorios", e.target.value)} placeholder="Carregador, capa..." /></div>
              <div className="space-y-1.5"><Label>Senha do Equipamento</Label><Input value={form.senha_equipamento} onChange={(e) => set("senha_equipamento", e.target.value)} placeholder="Opcional" /></div>
            </div>
            <div className="mt-3 space-y-1.5">
              <Label>Defeito relatado</Label>
              <Textarea value={form.defeito} onChange={(e) => set("defeito", e.target.value)} rows={2} required />
            </div>
          </div>

          {/* Diagnóstico e Observações separados */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Diagnóstico & Observações</h4>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Diagnóstico Técnico</Label>
                <Textarea value={form.diagnostico} onChange={(e) => set("diagnostico", e.target.value)} rows={2} placeholder="Descreva o diagnóstico técnico..." />
              </div>
              <div className="space-y-1.5">
                <Label>Observações</Label>
                <Textarea value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} rows={2} placeholder="Observações gerais..." />
              </div>
            </div>
          </div>

          {/* Serviços */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Serviços</h4>
            <div className="flex gap-2">
              <div className="flex-1">
                <Autocomplete
                  placeholder="Buscar serviço cadastrado..."
                  value={servicoSearch}
                  onChange={setServicoSearch}
                  items={(servicosList || []).map((s) => ({ id: s.id, label: s.nome, sublabel: `R$ ${(s.preco || 0).toFixed(2)}` }))}
                  onSelect={addServico}
                />
              </div>
              <Button type="button" variant="outline" size="sm" className="gap-1 shrink-0 h-10" onClick={() => setNovoServicoOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Novo</span>
              </Button>
            </div>
            {servicos.length > 0 && (
              <div className="mt-2 space-y-1">
                {servicos.map((s, i) => (
                  <div key={i} className="flex items-center justify-between bg-secondary/50 rounded px-3 py-1.5 text-sm">
                    <span>{s.nome}</span>
                    <div className="flex items-center gap-2">
                      <Input type="text" inputMode="decimal" value={s.preco === 0 ? "" : String(s.preco)} placeholder="0" onChange={(e) => {
                        const v = parseFloat(e.target.value.replace(/[^0-9.,]/g, "").replace(",", ".")) || 0;
                        setServicos((p) => p.map((x, j) => j === i ? { ...x, preco: v } : x));
                      }} className="h-7 w-24 text-xs" />
                      <button type="button" onClick={() => setServicos((p) => p.filter((_, j) => j !== i))}><X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Produtos */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Peças / Produtos</h4>
            <div className="flex gap-2">
              <div className="flex-1">
                <Autocomplete
                  placeholder="Buscar produto cadastrado..."
                  value={produtoSearch}
                  onChange={setProdutoSearch}
                  items={(produtosList || []).map((p) => ({ id: p.id, label: p.nome, sublabel: `R$ ${(p.preco_venda || 0).toFixed(2)} | Estoque: ${p.estoque}` }))}
                  onSelect={addProduto}
                />
              </div>
              <Button type="button" variant="outline" size="sm" className="gap-1 shrink-0 h-10" onClick={() => setNovoProdutoOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Novo</span>
              </Button>
            </div>
            {produtos.length > 0 && (
              <div className="mt-2 space-y-1">
                {produtos.map((p, i) => (
                  <div key={i} className="flex items-center justify-between bg-secondary/50 rounded px-3 py-1.5 text-sm">
                    <span>{p.nome}</span>
                    <div className="flex items-center gap-2">
                      <Input type="number" value={p.quantidade} onChange={(e) => {
                        const v = parseInt(e.target.value) || 1;
                        setProdutos((prev) => prev.map((x, j) => j === i ? { ...x, quantidade: v } : x));
                      }} className="h-7 w-16 text-xs" />
                      <span className="text-xs text-muted-foreground">x R$ {p.preco_unitario.toFixed(2)}</span>
                      <button type="button" onClick={() => setProdutos((prev) => prev.filter((_, j) => j !== i))}><X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info extra */}
          <div className="grid grid-cols-3 gap-3">
            {isEdit && (
              <div className="space-y-1.5">
                <Label>Status</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.status}
                  onChange={(e) => set("status", e.target.value)}
                >
                  {statusOptions.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="space-y-1.5"><Label>Técnico</Label><Input value={form.tecnico} onChange={(e) => set("tecnico", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Previsão de entrega</Label><Input type="date" value={form.previsao} onChange={(e) => set("previsao", e.target.value)} /></div>
          </div>

          {/* Desconto */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Desconto</h4>
            <div className="flex gap-3 items-end">
              <div className="space-y-1.5 w-40">
                <Label>Tipo</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={form.desconto_tipo}
                  onChange={(e) => set("desconto_tipo", e.target.value)}
                >
                  <option value="valor">R$ (Valor)</option>
                  <option value="percentual">% (Percentual)</option>
                </select>
              </div>
              <div className="space-y-1.5 flex-1">
                <Label>{form.desconto_tipo === "percentual" ? "Percentual (%)" : "Valor (R$)"}</Label>
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={form.desconto_valor === 0 ? "" : String(form.desconto_valor)}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9.,]/g, "").replace(",", ".");
                    setForm((p) => ({ ...p, desconto_valor: parseFloat(raw) || 0 }));
                  }}
                />
              </div>
            </div>
          </div>

          {/* Valores */}
          <div className="bg-secondary/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-mono">R$ {subtotal.toFixed(2)}</span>
            </div>
            {descontoCalc > 0 && (
              <>
                <div className="flex justify-between text-sm text-emerald-600">
                  <span>Desconto {form.desconto_tipo === "percentual" ? `(${form.desconto_valor}%)` : ""}</span>
                  <span className="font-mono">- R$ {descontoCalc.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-emerald-500 italic">
                  <span>Você economizou</span>
                  <span className="font-mono">R$ {descontoCalc.toFixed(2)}</span>
                </div>
              </>
            )}
            <div className="border-t border-border/50 pt-2 flex justify-between">
              <span className="font-semibold">Total</span>
              <span className="text-lg font-bold font-mono">R$ {valorTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Termo de Garantia */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Termo de Garantia</h4>
            <Textarea value={form.termo_garantia} onChange={(e) => set("termo_garantia", e.target.value)} rows={3} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Salvando..." : isEdit ? "Salvar" : "Abrir OS"}</Button>
          </DialogFooter>
        </form>

        <NovoServicoRapidoDialog
          open={novoServicoOpen}
          onOpenChange={setNovoServicoOpen}
          onCreated={(svc) => {
            setServicos((prev) => [...prev, { servico_id: svc.id, nome: svc.nome, preco: svc.preco }]);
          }}
        />
        <NovoProdutoRapidoDialog
          open={novoProdutoOpen}
          onOpenChange={setNovoProdutoOpen}
          onCreated={(prod) => {
            setProdutos((prev) => [...prev, { produto_id: prod.id, nome: prod.nome, quantidade: 1, preco_unitario: prod.preco_venda }]);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
