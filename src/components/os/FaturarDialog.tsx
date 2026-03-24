import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Loader2, Receipt, CreditCard, Banknote, QrCode, ArrowRightLeft } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";

const formasPagamento = [
  { value: "dinheiro", label: "Dinheiro", icon: Banknote },
  { value: "pix", label: "PIX", icon: QrCode },
  { value: "cartao_credito", label: "Cartão de Crédito", icon: CreditCard },
  { value: "cartao_debito", label: "Cartão de Débito", icon: CreditCard },
  { value: "transferencia", label: "Transferência", icon: ArrowRightLeft },
];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ordem: Tables<"ordens_servico"> | null;
  onConfirm: (formaPagamento: string) => Promise<void>;
  isSubmitting: boolean;
}

export function FaturarDialog({ open, onOpenChange, ordem, onConfirm, isSubmitting }: Props) {
  const [forma, setForma] = useState("");

  if (!ordem) return null;

  const handleConfirm = async () => {
    if (!forma) return;
    await onConfirm(forma);
    setForma("");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setForma(""); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-primary" />
            Faturar Ordem de Serviço
          </DialogTitle>
          <DialogDescription>
            Confirme o pagamento da {ordem.numero} e gere o recibo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Resumo */}
          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">OS</span>
              <span className="font-mono font-semibold text-primary">{ordem.numero}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Cliente</span>
              <span className="font-medium">{ordem.cliente_nome}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Equipamento</span>
              <span>{ordem.equipamento}</span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between">
              <span className="font-bold">Total</span>
              <span className="text-lg font-bold font-mono text-primary">R$ {(ordem.valor || 0).toFixed(2)}</span>
            </div>
          </div>

          {/* Forma de pagamento */}
          <div className="space-y-2">
            <Label>Forma de Pagamento *</Label>
            <Select value={forma} onValueChange={setForma}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a forma de pagamento" />
              </SelectTrigger>
              <SelectContent>
                {formasPagamento.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    <span className="flex items-center gap-2">
                      <f.icon className="h-3.5 w-3.5" />
                      {f.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={!forma || isSubmitting} className="gap-1.5">
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Receipt className="h-4 w-4" />}
            Confirmar Faturamento
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
