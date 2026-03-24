import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Building2 } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  empresa: Record<string, string>;
}

export function DocumentoPreviewDialog({ open, onOpenChange, empresa }: Props) {
  const nomeExibir = empresa.nome_fantasia || empresa.nome || "Nome da Empresa";
  const enderecoCompleto = [empresa.endereco, empresa.bairro, empresa.cidade && empresa.estado ? `${empresa.cidade}-${empresa.estado}` : empresa.cidade, empresa.cep].filter(Boolean).join(", ");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modelo de Documento</DialogTitle>
          <DialogDescription>Prévia de como os dados da empresa aparecerão nos PDFs e impressões</DialogDescription>
        </DialogHeader>

        <div className="border rounded-lg p-6 bg-white text-black space-y-4 font-sans text-sm">
          {/* Header */}
          <div className="flex items-start justify-between border-b pb-4">
            <div className="flex items-center gap-3">
              {empresa.logo_url ? (
                <img src={empresa.logo_url} alt="Logo" className="h-12 w-auto object-contain" />
              ) : (
                <div className="h-12 w-12 rounded bg-gray-100 flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-gray-400" />
                </div>
              )}
              <div>
                <p className="font-bold text-base" style={{ color: "#009696" }}>{nomeExibir}</p>
                {empresa.nome_fantasia && empresa.nome && (
                  <p className="text-xs text-gray-500">{empresa.nome}</p>
                )}
              </div>
            </div>
            <div className="text-right text-xs text-gray-600 space-y-0.5">
              {empresa.cnpj && <p>CNPJ: {empresa.cnpj}</p>}
              {empresa.inscricao_estadual && <p>IE: {empresa.inscricao_estadual}</p>}
            </div>
          </div>

          {/* Contact */}
          <div className="text-xs text-gray-600 space-y-0.5">
            {enderecoCompleto && <p>{enderecoCompleto}</p>}
            <p>
              {[
                empresa.telefone && `Tel: ${empresa.telefone}`,
                empresa.celular && `Cel: ${empresa.celular}`,
                empresa.email && `E-mail: ${empresa.email}`,
              ].filter(Boolean).join(" | ")}
            </p>
            {empresa.site && <p>{empresa.site}</p>}
            {empresa.redes_sociais && <p>{empresa.redes_sociais}</p>}
          </div>

          {/* Simulated OS content */}
          <div className="border-t pt-4 space-y-3">
            <div className="flex justify-between">
              <p className="font-bold text-sm" style={{ color: "#006464" }}>ORDEM DE SERVIÇO</p>
              <p className="font-mono text-xs">OS-2026-0001</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div><span className="text-gray-500">Cliente:</span> João da Silva</div>
              <div><span className="text-gray-500">Telefone:</span> (11) 99999-0000</div>
              <div><span className="text-gray-500">Equipamento:</span> Notebook Dell</div>
              <div><span className="text-gray-500">Defeito:</span> Não liga</div>
            </div>

            <div className="border-t pt-2">
              <p className="text-xs font-semibold text-gray-600 mb-1">SERVIÇOS</p>
              <div className="flex justify-between text-xs">
                <span>• Troca de placa</span><span>R$ 250,00</span>
              </div>
            </div>

            <div className="border-t pt-2">
              <p className="text-xs font-semibold text-gray-600 mb-1">PEÇAS</p>
              <div className="flex justify-between text-xs">
                <span>• Placa-mãe compatível (x1)</span><span>R$ 450,00</span>
              </div>
            </div>

            <div className="border-t pt-2 flex justify-between font-bold text-sm">
              <span>VALOR TOTAL</span><span>R$ 700,00</span>
            </div>

            <div className="border-t pt-4 mt-4">
              <p className="text-xs text-gray-500">Assinatura do Cliente:</p>
              <div className="border-b border-gray-400 w-48 mt-6 mb-1"></div>
              <p className="text-xs">João da Silva</p>
            </div>
          </div>

          {/* Footer */}
          <div className="border-t pt-2 text-center text-[10px] text-gray-400">
            {empresa.rodape_documento || `Documento gerado pelo ${nomeExibir}`}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
