import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/ui/money-input";
import { Autocomplete } from "@/components/ui/autocomplete";
import { useClientes, useProdutos } from "@/hooks/useOrdensData";
import { useAuth } from "@/contexts/AuthContext";
import { Plus, Trash2 } from "lucide-react";

export interface VendaFormData {
  cliente_id: string;
  cliente_nome: string;
  pagamento: string;
  status_entrega: string;
  itens: VendaItemForm[];
}

export interface VendaItemForm {
  produto_id: string;
  nome: string;
  quantidade: number;
  preco_unitario: number;
}

interface VendaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: VendaFormData) => Promise<void>;
  loading: boolean;
  initialProduto?: { id: string; nome: string; preco_venda: number } | null;
}

export function VendaFormDialog({ open, onOpenChange, onSubmit, loading, initialProduto }: VendaFormDialogProps) {
  const [clienteSearch, setClienteSearch] = useState("");
  const [produtoSearch, setProdutoSearch] = useState("");
  const [clienteId, setClienteId] = useState("");
  const [clienteNome, setClienteNome] = useState("");
  const [pagamento, setPagamento] = useState("");
  const [statusEntrega, setStatusEntrega] = useState("nenhum");
  const [itens, setItens] = useState<VendaItemForm[]>([]);
  const { empresaId } = useAuth();

  const { data: clientesList } = useClientes(clienteSearch, empresaId);
  const { data: produtosList } = useProdutos(produtoSearch, empresaId);

  const total = itens.reduce((sum, i) => sum + i.quantidade * i.preco_unitario, 0);

  // Reset all state when dialog opens/closes
  useEffect(() => {
    if (open) {
      // Reset to initial state
      setClienteSearch("");
      setClienteId("");
      setClienteNome("");
      setPagamento("");
      setStatusEntrega("nenhum");
      setProdutoSearch("");
      if (initialProduto) {
        setItens([{ produto_id: initialProduto.id, nome: initialProduto.nome, quantidade: 1, preco_unitario: initialProduto.preco_venda }]);
      } else {
        setItens([]);
      }
    }
  }, [open, initialProduto]);

  const addItem = () => {
    setItens(prev => [...prev, { produto_id: "", nome: "", quantidade: 1, preco_unitario: 0 }]);
  };

  const removeItem = (idx: number) => {
    setItens(prev => prev.filter((_, i) => i !== idx));
  };

  const updateItem = (idx: number, field: keyof VendaItemForm, value: any) => {
    setItens(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  };

  const handleClose = () => {
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (itens.length === 0) return;
    await onSubmit({
      cliente_id: clienteId,
      cliente_nome: clienteNome || clienteSearch,
      pagamento,
      status_entrega: statusEntrega,
      itens,
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova Venda</DialogTitle>
          <DialogDescription>Adicione produtos e registre a venda.</DialogDescription>
        </DialogHeader>
        <form id="venda-form" onSubmit={handleSubmit} className="space-y-4">
          {/* Cliente */}
          <div className="space-y-2">
            <Label>Cliente</Label>
            <Autocomplete
              placeholder="Buscar cliente..."
              value={clienteSearch}
              onChange={(v) => { setClienteSearch(v); setClienteNome(v); setClienteId(""); }}
              items={(clientesList || []).map(c => ({ id: c.id, label: c.nome, sublabel: c.telefone || undefined }))}
              onSelect={(item) => {
                const c = clientesList?.find(x => x.id === item.id);
                if (c) { setClienteSearch(c.nome); setClienteId(c.id); setClienteNome(c.nome); }
              }}
            />
          </div>

          {/* Itens */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Produtos</Label>
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={addItem}>
                <Plus className="h-3 w-3" />Adicionar
              </Button>
            </div>
            {itens.length === 0 && (
              <p className="text-sm text-muted-foreground py-4 text-center border border-dashed rounded-md">
                Nenhum produto adicionado. Clique em "Adicionar".
              </p>
            )}
            {itens.map((item, idx) => (
              <div key={idx} className="flex gap-2 items-end border border-border/50 rounded-md p-2">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Produto</Label>
                  <Autocomplete
                    placeholder="Buscar produto..."
                    value={item.nome}
                    onChange={(v) => { updateItem(idx, "nome", v); setProdutoSearch(v); }}
                    items={(produtosList || []).map(p => ({
                      id: p.id,
                      label: p.nome,
                      sublabel: `R$ ${(p.preco_venda || 0).toFixed(2)} — Est: ${p.estoque || 0}`,
                    }))}
                    onSelect={(sel) => {
                      const p = produtosList?.find(x => x.id === sel.id);
                      if (p) {
                        updateItem(idx, "produto_id", p.id);
                        updateItem(idx, "nome", p.nome);
                        updateItem(idx, "preco_unitario", p.preco_venda || 0);
                      }
                    }}
                  />
                </div>
                <div className="w-20 space-y-1">
                  <Label className="text-xs">Qtd</Label>
                  <Input
                    inputMode="numeric"
                    value={item.quantidade === 0 ? "" : String(item.quantidade)}
                    onChange={e => updateItem(idx, "quantidade", parseInt(e.target.value) || 0)}
                    onBlur={e => { if (!e.target.value) updateItem(idx, "quantidade", 1); }}
                    className="h-9"
                  />
                </div>
                <div className="w-28 space-y-1">
                  <Label className="text-xs">Preço Unit.</Label>
                  <MoneyInput
                    value={item.preco_unitario}
                    onChange={(v) => updateItem(idx, "preco_unitario", v)}
                  />
                </div>
                <div className="w-24 text-right space-y-1">
                  <Label className="text-xs">Subtotal</Label>
                  <p className="text-sm font-mono font-medium h-9 flex items-center justify-end">
                    R$ {(item.quantidade * item.preco_unitario).toFixed(2)}
                  </p>
                </div>
                <Button type="button" variant="ghost" size="sm" className="h-9 w-9 p-0 text-destructive" onClick={() => removeItem(idx)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            {itens.length > 0 && (
              <div className="flex justify-end pt-1">
                <span className="text-sm font-bold">Total: <span className="text-primary font-mono">R$ {total.toFixed(2)}</span></span>
              </div>
            )}
          </div>

          {/* Payment & Delivery */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Forma de pagamento</Label>
              <select
                value={pagamento}
                onChange={e => setPagamento(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Selecione...</option>
                <option value="pix">PIX</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="cartao_credito">Cartão de Crédito</option>
                <option value="cartao_debito">Cartão de Débito</option>
                <option value="transferencia">Transferência</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Status da entrega</Label>
              <select
                value={statusEntrega}
                onChange={e => setStatusEntrega(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="nenhum">Sem entrega</option>
                <option value="pendente">Pendente</option>
                <option value="enviado">Enviado</option>
                <option value="entregue">Entregue</option>
              </select>
            </div>
          </div>

        </form>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>Cancelar</Button>
          <Button type="button" disabled={loading || itens.length === 0} onClick={() => (document.getElementById('venda-form') as HTMLFormElement)?.requestSubmit()}>
            {loading ? "Salvando..." : "Registrar Venda"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
