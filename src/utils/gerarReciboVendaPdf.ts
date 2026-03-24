import jsPDF from "jspdf";
import type { Empresa } from "@/hooks/useEmpresa";

const formaLabels: Record<string, string> = {
  dinheiro: "Dinheiro",
  pix: "PIX",
  cartao_credito: "Cartão de Crédito",
  cartao_debito: "Cartão de Débito",
  transferencia: "Transferência Bancária",
};

interface VendaData {
  numero: string;
  cliente_nome: string;
  total: number;
  pagamento: string | null;
  status: string;
  created_at: string;
}

async function loadImage(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d")!.drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src = url;
  });
}

export async function gerarReciboVendaPdf(
  venda: VendaData,
  empresa?: Empresa | null
) {
  const doc = new jsPDF();
  const w = doc.internal.pageSize.getWidth();
  let y = 15;

  const nomeEmpresa = empresa?.nome_fantasia || empresa?.nome || "Empresa";

  // ═══════════════════ CABEÇALHO ═══════════════════
  if (empresa?.logo_url) {
    try {
      const img = await loadImage(empresa.logo_url);
      doc.addImage(img, "PNG", 14, y - 2, 22, 11);
    } catch {}
  }

  const headerX = empresa?.logo_url ? 40 : 14;
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 120, 120);
  doc.text(nomeEmpresa, headerX, y + 3);

  const infoLines: string[] = [];
  if (empresa?.cnpj) infoLines.push(`CNPJ: ${empresa.cnpj}`);
  const phones = [empresa?.telefone, empresa?.celular].filter(Boolean).join(" | ");
  if (phones) infoLines.push(`Tel: ${phones}`);
  const endereco = [empresa?.endereco, empresa?.bairro, empresa?.cidade && empresa?.estado ? `${empresa.cidade}-${empresa.estado}` : empresa?.cidade, empresa?.cep].filter(Boolean).join(", ");
  if (endereco) infoLines.push(endereco);

  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100);
  infoLines.forEach((line, i) => {
    doc.text(line, headerX, y + 7 + i * 3.5);
  });

  // Título
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 100, 100);
  doc.text("RECIBO DE VENDA", w - 14, y + 2, { align: "right" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80);
  doc.text(`Ref: ${venda.numero}`, w - 14, y + 7, { align: "right" });
  doc.text(`Data: ${new Date(venda.created_at).toLocaleDateString("pt-BR")}`, w - 14, y + 11, { align: "right" });

  y += Math.max(18, 7 + infoLines.length * 3.5 + 4);
  doc.setDrawColor(0, 120, 120);
  doc.setLineWidth(0.5);
  doc.line(14, y, w - 14, y);
  y += 8;

  // ═══════════════════ STATUS ═══════════════════
  const isPaga = venda.status === "paga" || venda.status === "concluida";
  if (isPaga) {
    doc.setFillColor(0, 150, 80);
    doc.rect(14, y - 3, w - 28, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(255);
    doc.text("PAGAMENTO CONFIRMADO", w / 2, y + 2, { align: "center" });
    y += 12;
  }

  // ═══════════════════ DADOS DO CLIENTE ═══════════════════
  doc.setFillColor(240, 248, 248);
  doc.rect(14, y - 3, w - 28, 14, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(0, 100, 100);
  doc.text("CLIENTE", 18, y + 1);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(40);
  doc.text(venda.cliente_nome, 18, y + 7);
  y += 18;

  // ═══════════════════ RESUMO FINANCEIRO ═══════════════════
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(0, 100, 100);
  doc.text("RESUMO FINANCEIRO", 18, y);
  y += 6;

  doc.setDrawColor(200);
  doc.setLineWidth(0.2);

  // Total
  doc.setFillColor(0, 120, 120);
  doc.rect(14, y - 3, w - 28, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255);
  doc.text("TOTAL", 18, y + 3);
  doc.text(`R$ ${venda.total.toFixed(2)}`, w - 18, y + 3, { align: "right" });
  y += 14;

  // Forma de pagamento
  if (venda.pagamento) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(60);
    doc.text(`Forma de pagamento: ${formaLabels[venda.pagamento] || venda.pagamento}`, 18, y);
    y += 10;
  }

  // ═══════════════════ PIX (apenas se pagamento pendente) ═══════════════════
  if (empresa?.chave_pix && venda.pagamento?.includes("pix") && !isPaga) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(0, 100, 100);
    doc.text("DADOS PIX", 18, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40);
    doc.text(`Chave: ${empresa.chave_pix}`, 18, y);
    y += 10;

    if (empresa.qrcode_pix_url) {
      try {
        const qr = await loadImage(empresa.qrcode_pix_url);
        doc.addImage(qr, "PNG", w / 2 - 20, y, 40, 40);
        y += 45;
      } catch {}
    }
  }

  // ═══════════════════ RODAPÉ ═══════════════════
  y += 10;
  doc.setDrawColor(0, 120, 120);
  doc.setLineWidth(0.3);
  doc.line(14, y, w - 14, y);
  y += 8;

  if (empresa?.rodape_documento) {
    doc.setFontSize(7);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(120);
    const lines = doc.splitTextToSize(empresa.rodape_documento, w - 28);
    doc.text(lines, w / 2, y, { align: "center" });
  }

  doc.save(`Recibo_${venda.numero}.pdf`);
}
