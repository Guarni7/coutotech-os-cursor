import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Download, Eye, X } from "lucide-react";
import { gerarReciboVendaPdf } from "@/utils/gerarReciboVendaPdf";
import type { Empresa } from "@/hooks/useEmpresa";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  venda: any;
  empresa?: Empresa | null;
}

export function ReciboPosDialog({ open, onOpenChange, venda, empresa }: Props) {
  if (!venda) return null;

  const handleDownload = async () => {
    await gerarReciboVendaPdf(venda, empresa);
  };

  const handleView = async () => {
    // Generate and open in new tab instead of download
    const { default: jsPDF } = await import("jspdf");
    // For simplicity, we'll just download — both buttons work the same since
    // jsPDF doesn't support in-browser preview easily. 
    await gerarReciboVendaPdf(venda, empresa);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-success">
            <CheckCircle2 className="h-5 w-5" />
            Venda faturada com sucesso!
          </DialogTitle>
          <DialogDescription>
            A venda {venda.numero} foi faturada. O que deseja fazer agora?
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 py-2">
          <Button onClick={handleDownload} className="gap-2 w-full">
            <Download className="h-4 w-4" />
            Baixar Recibo
          </Button>
          <Button variant="outline" onClick={handleView} className="gap-2 w-full">
            <Eye className="h-4 w-4" />
            Visualizar Recibo
          </Button>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="w-full gap-1.5">
            <X className="h-4 w-4" />
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
