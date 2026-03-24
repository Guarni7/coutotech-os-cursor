import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { useState } from "react";

const statusOptions = [
  { value: "recebido", label: "Recebido", cls: "bg-primary/15 text-primary border-primary/30" },
  { value: "analise", label: "Em Análise", cls: "bg-blue-100 text-blue-700 border-blue-300" },
  { value: "aguardando_aprovacao", label: "Aguardando Aprovação", cls: "bg-amber-100 text-amber-700 border-amber-300" },
  { value: "manutencao", label: "Em Manutenção", cls: "bg-cyan-100 text-cyan-700 border-cyan-300" },
  { value: "finalizado", label: "Finalizado", cls: "bg-emerald-100 text-emerald-700 border-emerald-300" },
  { value: "pronto_retirada", label: "Pronto para Retirada", cls: "bg-violet-100 text-violet-700 border-violet-300" },
  { value: "entregue", label: "Entregue", cls: "bg-slate-100 text-slate-700 border-slate-300" },
];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ordemNumero: string;
  currentStatus: string;
  onConfirm: (newStatus: string) => void;
  isSubmitting?: boolean;
}

export function AlterarStatusDialog({ open, onOpenChange, ordemNumero, currentStatus, onConfirm, isSubmitting }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  const handleOpen = (v: boolean) => {
    if (!v) setSelected(null);
    onOpenChange(v);
  };

  const activeSelected = selected ?? currentStatus;

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRight className="h-4 w-4 text-primary" />
            Alterar Status — {ordemNumero}
          </DialogTitle>
          <DialogDescription>Selecione o novo status da ordem de serviço</DialogDescription>
        </DialogHeader>

        <div className="space-y-2 py-2">
          {statusOptions.map((opt) => {
            const isCurrent = opt.value === currentStatus;
            const isSelected = opt.value === activeSelected;
            return (
              <button
                key={opt.value}
                onClick={() => setSelected(opt.value)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg border-2 transition-all text-left ${
                  isSelected
                    ? `${opt.cls} ring-2 ring-offset-1 ring-primary/30`
                    : "border-border/50 hover:border-border hover:bg-muted/30"
                }`}
              >
                <div className={`h-3 w-3 rounded-full ${isSelected ? "bg-current" : "bg-muted-foreground/30"}`} />
                <span className={`text-sm font-medium flex-1 ${isSelected ? "" : "text-foreground"}`}>
                  {opt.label}
                </span>
                {isCurrent && (
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0">Atual</Badge>
                )}
                {isSelected && !isCurrent && (
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => handleOpen(false)}>Cancelar</Button>
          <Button
            size="sm"
            disabled={!selected || selected === currentStatus || isSubmitting}
            onClick={() => selected && onConfirm(selected)}
          >
            {isSubmitting ? "Salvando..." : "Confirmar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
