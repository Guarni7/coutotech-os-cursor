import jsPDF from "jspdf";
import type { OrdemServico, OsServico, OsProduto } from "@/hooks/useOrdensData";
import type { Empresa } from "@/hooks/useEmpresa";

const formaLabels: Record<string, string> = {
  dinheiro: "Dinheiro",
  pix: "PIX",
  cartao_credito: "Cartão de Crédito",
  cartao_debito: "Cartão de Débito",
  transferencia: "Transferência Bancária",
};

export async function gerarReciboPdf(
  os: OrdemServico,
  servicos: OsServico[] = [],
  produtos: OsProduto[] = [],
  empresa?: Empresa | null
) {
  const doc = new jsPDF();
  const w = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  let y = 15;
  const osAny = os as any;

  const nomeEmpresa = empresa?.nome_fantasia || empresa?.nome || "Coutotech-OS";

  const BOTTOM_MARGIN = 12;
  const checkPage = (need: number) => {
    if (y + need > pageH - BOTTOM_MARGIN) { doc.addPage(); y = 15; }
  };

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

  // Título RECIBO
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 100, 100);
  doc.text("RECIBO", w - 14, y + 2, { align: "right" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80);
  doc.text(`Ref: ${os.numero}`, w - 14, y + 7, { align: "right" });
  doc.text(`Data: ${new Date(osAny.data_pagamento || new Date()).toLocaleDateString("pt-BR")}`, w - 14, y + 11, { align: "right" });

  y += Math.max(18, 7 + infoLines.length * 3.5 + 4);
  doc.setDrawColor(0, 120, 120);
  doc.setLineWidth(0.5);
  doc.line(14, y, w - 14, y);
  y += 8;

  // ═══════════════════ CONFIRMAÇÃO DE PAGAMENTO ═══════════════════
  doc.setFillColor(0, 150, 80);
  doc.rect(14, y - 3, w - 28, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(255);
  doc.text("PAGAMENTO CONFIRMADO", w / 2, y + 1, { align: "center" });
  y += 12;

  // ═══════════════════ DADOS DO CLIENTE ═══════════════════
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 100, 100);
  doc.text("DADOS DO CLIENTE", 14, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(40);
  doc.setFontSize(8);
  doc.text(`Nome: ${os.cliente_nome}`, 14, y); y += 4.5;
  if (os.cliente_telefone) { doc.text(`Telefone: ${os.cliente_telefone}`, 14, y); y += 4.5; }
  y += 4;

  // ═══════════════════ DADOS DO SERVIÇO ═══════════════════
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 100, 100);
  doc.text("SERVIÇO REALIZADO", 14, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(40);
  doc.setFontSize(8);
  doc.text(`Equipamento: ${os.equipamento}`, 14, y);
  if (os.marca) doc.text(`Marca: ${os.marca}`, 110, y);
  y += 4.5;
  if (os.modelo) { doc.text(`Modelo: ${os.modelo}`, 14, y); y += 4.5; }
  y += 4;

  // ═══════════════════ ITENS ═══════════════════
  if (servicos.length > 0) {
    checkPage(15);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 100, 100);
    doc.text("SERVIÇOS", 14, y);
    y += 5;
    doc.setFillColor(240, 240, 240);
    doc.rect(14, y - 3, w - 28, 6, "F");
    doc.setFontSize(7);
    doc.setTextColor(80);
    doc.text("Serviço", 16, y);
    doc.text("Valor", w - 16, y, { align: "right" });
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40);
    doc.setFontSize(8);
    servicos.forEach((s) => {
      checkPage(6);
      doc.text(s.nome, 16, y);
      doc.text(`R$ ${(s.preco || 0).toFixed(2)}`, w - 16, y, { align: "right" });
      y += 4.5;
    });
    y += 3;
  }

  if (produtos.length > 0) {
    checkPage(15);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 100, 100);
    doc.text("PEÇAS / PRODUTOS", 14, y);
    y += 5;
    doc.setFillColor(240, 240, 240);
    doc.rect(14, y - 3, w - 28, 6, "F");
    doc.setFontSize(7);
    doc.setTextColor(80);
    doc.text("Produto", 16, y);
    doc.text("Qtd", 120, y);
    doc.text("Total", w - 16, y, { align: "right" });
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40);
    doc.setFontSize(8);
    produtos.forEach((p) => {
      checkPage(6);
      doc.text(p.nome, 16, y);
      doc.text(`${p.quantidade || 1}`, 122, y);
      doc.text(`R$ ${((p.preco_unitario || 0) * (p.quantidade || 1)).toFixed(2)}`, w - 16, y, { align: "right" });
      y += 4.5;
    });
    y += 3;
  }

  // ═══════════════════ RESUMO FINANCEIRO ═══════════════════
  checkPage(30);
  const subtotal = servicos.reduce((s, i) => s + (i.preco || 0), 0) + produtos.reduce((s, i) => s + (i.preco_unitario || 0) * (i.quantidade || 1), 0);
  const descontoTipo = osAny.desconto_tipo || "valor";
  const descontoValor = osAny.desconto_valor || 0;
  const descontoCalc = descontoTipo === "percentual" ? subtotal * (descontoValor / 100) : descontoValor;
  const totalFinal = Math.max(0, subtotal - descontoCalc);

  doc.setDrawColor(0, 120, 120);
  doc.setLineWidth(0.5);
  doc.line(14, y, w - 14, y);
  y += 6;

  doc.setTextColor(60);
  doc.setFontSize(9);
  doc.text("Subtotal:", 14, y);
  doc.text(`R$ ${subtotal.toFixed(2)}`, w - 14, y, { align: "right" });
  y += 5;

  if (descontoCalc > 0) {
    doc.setTextColor(0, 150, 80);
    doc.text(`Desconto${descontoTipo === "percentual" ? ` (${descontoValor}%)` : ""}:`, 14, y);
    doc.text(`- R$ ${descontoCalc.toFixed(2)}`, w - 14, y, { align: "right" });
    y += 5;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(0, 100, 100);
  doc.text("TOTAL PAGO:", 14, y);
  doc.text(`R$ ${totalFinal.toFixed(2)}`, w - 14, y, { align: "right" });
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(60);
  doc.text(`Forma de Pagamento: ${formaLabels[osAny.forma_pagamento] || osAny.forma_pagamento || "---"}`, 14, y);
  y += 8;

  // ═══════════════════ PIX QR CODE (apenas se pagamento pendente) ═══════════════════
  const isPago = os.status === "pago" || os.status === "concluido" || os.status === "faturado" || osAny.data_pagamento;
  if (osAny.forma_pagamento === "pix" && empresa && !isPago) {
    const empresaAny = empresa as any;
    const chavePix = empresaAny.chave_pix;
    const qrCodeUrl = empresaAny.qrcode_pix_url;

    if (chavePix || qrCodeUrl) {
      checkPage(60);
      doc.setFillColor(240, 248, 245);
      const boxH = qrCodeUrl ? 55 : 20;
      doc.rect(14, y - 3, w - 28, boxH, "F");
      doc.setDrawColor(0, 150, 80);
      doc.setLineWidth(0.5);
      doc.rect(14, y - 3, w - 28, boxH, "S");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(0, 120, 80);
      doc.text("PAGUE VIA PIX", w / 2, y + 2, { align: "center" });
      y += 7;

      if (chavePix) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(40);
        doc.text(`Chave PIX: ${chavePix}`, w / 2, y, { align: "center" });
        y += 5;
      }

      if (qrCodeUrl) {
        try {
          const qrImg = await loadImage(qrCodeUrl);
          const qrSize = 35;
          doc.addImage(qrImg, "PNG", w / 2 - qrSize / 2, y, qrSize, qrSize);
          y += qrSize + 3;
          doc.setFontSize(7);
          doc.setTextColor(100);
          doc.text("Escaneie o QR Code acima para pagar", w / 2, y, { align: "center" });
          y += 5;
        } catch {
          y += 5;
        }
      }

      y += 5;
    }
  }


  // ═══════════════════ ASSINATURAS ═══════════════════
  checkPage(30);
  doc.setDrawColor(150);
  doc.setLineWidth(0.3);
  doc.line(14, y + 12, 90, y + 12);
  doc.setFontSize(8);
  doc.setTextColor(60);
  doc.text("Assinatura do Cliente", 35, y + 16);
  doc.setFontSize(7);
  doc.text(os.cliente_nome, 35, y + 20);

  doc.line(w - 90, y + 12, w - 14, y + 12);
  doc.setFontSize(8);
  doc.text("Assinatura do Responsável", w - 70, y + 16);
  doc.setFontSize(7);
  doc.text(nomeEmpresa, w - 70, y + 20);

  doc.setFontSize(7);
  doc.text(`Data: ${new Date().toLocaleDateString("pt-BR")}`, 14, y + 20);

  // ═══════════════════ RODAPÉ ═══════════════════
  doc.setFontSize(6);
  doc.setTextColor(150);
  const rodape = empresa?.rodape_documento || `Documento gerado pelo ${nomeEmpresa}`;
  doc.text(rodape, w / 2, pageH - 8, { align: "center" });

  doc.save(`Recibo-${os.numero}.pdf`);
}

function loadImage(url: string): Promise<string> {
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
