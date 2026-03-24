import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/ui/money-input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Banknote, QrCode, CreditCard, ArrowRightLeft } from "lucide-react";
import type { Empresa } from "@/hooks/useEmpresa";
import { useAuditCrud } from "@/hooks/useAuditCrud";

interface FaturarVendaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  venda: any;
  itens: any[];
  empresa?: Empresa | null;
  onFaturado?: (venda: any) => void;
}

const formasPagamento = [
  { value: "pix", label: "PIX", icon: QrCode },
  { value: "dinheiro", label: "Dinheiro", icon: Banknote },
  { value: "cartao_credito", label: "Cartão de Crédito", icon: CreditCard },
  { value: "cartao_debito", label: "Cartão de Débito", icon: CreditCard },
  { value: "transferencia", label: "Transferência", icon: ArrowRightLeft },
];

export function FaturarVendaDialog({ open, onOpenChange, venda, itens, empresa, onFaturado }: FaturarVendaDialogProps) {
  const [formaPagamento, setFormaPagamento] = useState(venda?.pagamento || "pix");
  const [valorRecebido, setValorRecebido] = useState(0);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient();
  const { logAction } = useAuditCrud();

  const total = venda?.total || 0;
  const troco = formaPagamento === "dinheiro" && valorRecebido > total ? valorRecebido - total : 0;

  const handleFaturar = async () => {
    if (!venda) return;
    if (formaPagamento === "dinheiro" && valorRecebido < total) {
      toast({ title: "Valor recebido insuficiente", description: "O valor recebido deve ser igual ou maior que o total.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error: vendaErr } = await supabase
        .from("vendas")
        .update({
          status: "paga",
          pagamento: formaPagamento,
        } as any)
        .eq("id", venda.id);
      if (vendaErr) throw vendaErr;

      for (const item of itens) {
        if (item.produto_id) {
          const { data: prod } = await supabase
            .from("produtos")
            .select("estoque")
            .eq("id", item.produto_id)
            .maybeSingle();
          if (prod) {
            const newEstoque = Math.max(0, (prod.estoque || 0) - (item.quantidade || 1));
            await supabase.from("produtos").update({ estoque: newEstoque }).eq("id", item.produto_id);
          }
        }
      }

      if (venda.empresa_id && venda.total > 0) {
        await supabase.from("movimentacoes_financeiras").insert({
          empresa_id: venda.empresa_id,
          tipo: "receita",
          categoria: "venda_produto",
          descricao: `Venda ${venda.numero} - ${venda.cliente_nome}`,
          valor: venda.total,
          data: new Date().toISOString(),
          status: "pago",
          origem: "venda_faturamento",
          forma_pagamento: formaPagamento,
          data_pagamento: new Date().toISOString(),
          referencia_tipo: "venda",
          referencia_id: venda.id,
          cliente_id: venda.cliente_id || null,
        } as any);
      }

      qc.invalidateQueries({ queryKey: ["vendas"] });
      qc.invalidateQueries({ queryKey: ["venda_itens"] });
      qc.invalidateQueries({ queryKey: ["produtos"] });
      qc.invalidateQueries({ queryKey: ["movimentacoes_financeiras"] });

      // Don't auto-download receipt — notify parent to show post-faturamento dialog
      const faturadaVenda = { ...venda, status: "paga", pagamento: formaPagamento };
      
      toast({ title: "Venda faturada com sucesso!", description: "Estoque atualizado e receita registrada." });
      logAction("FATURAMENTO_VENDA", "vendas", venda.id, { forma_pagamento: formaPagamento, total: venda.total, numero: venda.numero });
      onOpenChange(false);
      
      if (onFaturado) {
        onFaturado(faturadaVenda);
      }
    } catch (err: any) {
      toast({ title: "Erro ao faturar", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (!venda) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-success" />
            Faturar Venda
          </DialogTitle>
          <DialogDescription>
            Confira os itens da venda {venda.numero} antes de confirmar o pagamento.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Client Info */}
          <div className="rounded-lg border border-border/50 p-3 space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Cliente</span>
              <span className="font-medium">{venda.cliente_nome}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Código</span>
              <span className="font-mono text-xs text-primary">{venda.numero}</span>
            </div>
          </div>

          {/* Items List */}
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-wider text-muted-foreground">Itens da Venda</Label>
            <div className="rounded-lg border border-border/50 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 border-b border-border/50">
                    <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Produto</th>
                    <th className="text-center py-2 px-3 text-xs font-medium text-muted-foreground">Qtd</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Unit.</th>
                    <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {itens.map((item: any, idx: number) => (
                    <tr key={item.id || idx} className="border-b border-border/30 last:border-0">
                      <td className="py-2 px-3 font-medium">{item.nome}</td>
                      <td className="py-2 px-3 text-center">{item.quantidade}</td>
                      <td className="py-2 px-3 text-right font-mono text-xs">R$ {(item.preco_unitario || 0).toFixed(2)}</td>
                      <td className="py-2 px-3 text-right font-mono text-xs font-medium">R$ {((item.quantidade || 1) * (item.preco_unitario || 0)).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="bg-muted/30 border-t border-border/50 px-3 py-2 flex justify-between font-bold">
                <span>Total</span>
                <span className="text-primary font-mono">R$ {(total).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-2">
            <Label>Forma de Pagamento</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {formasPagamento.map((f) => {
                const Icon = f.icon;
                const isSelected = formaPagamento === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => {
                      setFormaPagamento(f.value);
                      if (f.value !== "dinheiro") setValorRecebido(0);
                    }}
                    className={`flex items-center gap-2 rounded-lg border-2 p-2.5 text-sm transition-all ${
                      isSelected
                        ? "border-primary bg-primary/5 text-primary font-medium"
                        : "border-border hover:border-primary/40 text-muted-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Change calculation for cash */}
          {formaPagamento === "dinheiro" && (
            <div className="rounded-lg border border-border/50 p-4 space-y-3 bg-muted/20">
              <div className="space-y-2">
                <Label>Valor Recebido</Label>
                <MoneyInput
                  value={valorRecebido}
                  onChange={setValorRecebido}
                  placeholder="0,00"
                />
              </div>
              {valorRecebido > 0 && (
                <div className="flex justify-between items-center pt-2 border-t border-border/50">
                  <span className="text-sm font-medium">Troco</span>
                  <span className={`text-lg font-bold font-mono ${troco > 0 ? "text-success" : valorRecebido < total ? "text-destructive" : "text-foreground"}`}>
                    R$ {troco.toFixed(2)}
                  </span>
                </div>
              )}
              {valorRecebido > 0 && valorRecebido < total && (
                <p className="text-xs text-destructive">Valor recebido menor que o total da venda.</p>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button
            onClick={handleFaturar}
            disabled={loading || (formaPagamento === "dinheiro" && valorRecebido > 0 && valorRecebido < total)}
            className="bg-success hover:bg-success/90 text-success-foreground"
          >
            {loading ? "Faturando..." : "Confirmar Faturamento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
