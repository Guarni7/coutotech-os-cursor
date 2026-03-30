import jsPDF from "jspdf";
import type { OrdemServico, OsServico, OsProduto } from "@/hooks/useOrdensData";
import type { Empresa } from "@/hooks/useEmpresa";

const statusLabels: Record<string, string> = {
  recebido: "Recebido",
  analise: "Em Análise",
  aguardando_aprovacao: "Aguardando Aprovação",
  manutencao: "Em Manutenção",
  finalizado: "Finalizado",
  aberta: "Aberta",
  andamento: "Em Andamento",
  aguardando: "Aguardando Peça",
  finalizada: "Finalizada",
  entregue: "Entregue",
};

export async function gerarPdfOS(
  os: OrdemServico,
  servicos: OsServico[] = [],
  produtos: OsProduto[] = [],
  empresa?: Empresa | null,
  options?: { returnBlob?: boolean }
): Promise<Blob | void> {
  const doc = new jsPDF();
  const w = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  let y = 15;
  const osAny = os as any;

  const nomeEmpresa = empresa?.nome_fantasia || empresa?.nome || "Coutotech-OS";

  // Menor margem inferior para evitar quebra "cedo demais" (comum virar 2 páginas sem necessidade)
  const BOTTOM_MARGIN = 12;
  const checkPage = (need: number) => {
    if (y + need > pageH - BOTTOM_MARGIN) { doc.addPage(); y = 15; }
  };

  // ═══════════════════ CABEÇALHO EMPRESA ═══════════════════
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
  const extras = [empresa?.email, empresa?.site].filter(Boolean).join(" | ");
  if (extras) infoLines.push(extras);

  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100);
  infoLines.forEach((line, i) => {
    doc.text(line, headerX, y + 7 + i * 3.5);
  });

  // Número da OS destaque
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 100, 100);
  doc.text(os.numero, w - 14, y + 2, { align: "right" });
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(80);
  doc.text(`Status: ${statusLabels[os.status] || os.status}`, w - 14, y + 7, { align: "right" });
  doc.text(`Data: ${new Date(os.data_entrada).toLocaleDateString("pt-BR")}`, w - 14, y + 11, { align: "right" });

  y += Math.max(18, 7 + infoLines.length * 3.5 + 4);
  doc.setDrawColor(0, 120, 120);
  doc.setLineWidth(0.5);
  doc.line(14, y, w - 14, y);
  y += 8;

  // ═══════════════════ FUNÇÕES AUXILIARES ═══════════════════
  const section = (title: string) => {
    checkPage(15);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 100, 100);
    doc.text(title, 14, y);
    y += 1;
    doc.setDrawColor(0, 150, 150);
    doc.setLineWidth(0.3);
    doc.line(14, y, 70, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40);
    doc.setFontSize(8);
  };

  const field = (label: string, value: string, x: number = 14) => {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(80);
    doc.text(`${label}:`, x, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40);
    const labelW = doc.getTextWidth(`${label}:`);
    const gap = 2; // dá “respiro” visual após os dois pontos
    doc.text(value || "—", x + labelW + gap, y);
  };

  // ═══════════════════ DADOS DO CLIENTE ═══════════════════
  section("DADOS DO CLIENTE");
  field("Nome", os.cliente_nome); y += 4.5;
  field("Telefone", os.cliente_telefone || "—"); y += 4.5;
  y += 4;

  // ═══════════════════ EQUIPAMENTO ═══════════════════
  section("INFORMAÇÕES DO EQUIPAMENTO");
  field("Equipamento", os.equipamento); field("Marca", os.marca || "—", 110); y += 4.5;
  field("Modelo", os.modelo || "—"); field("Nº de Série", osAny.numero_serie || "—", 110); y += 4.5;
  if (osAny.acessorios) { field("Acessórios", osAny.acessorios); y += 4.5; }
  if (osAny.senha_equipamento) { field("Senha", osAny.senha_equipamento); y += 4.5; }
  y += 2;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(80);
  doc.text("Defeito Relatado:", 14, y); y += 4;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(40);
  const defeitoLines = doc.splitTextToSize(os.defeito, w - 28);
  doc.text(defeitoLines, 14, y);
  y += defeitoLines.length * 3.5 + 4;

  // ═══════════════════ DIAGNÓSTICO ═══════════════════
  if (osAny.diagnostico) {
    section("DIAGNÓSTICO TÉCNICO");
    const diagLines = doc.splitTextToSize(osAny.diagnostico, w - 28);
    doc.text(diagLines, 14, y);
    y += diagLines.length * 3.5 + 4;
  }

  // ═══════════════════ OBSERVAÇÕES ═══════════════════
  if (os.observacoes) {
    section("OBSERVAÇÕES");
    const obsLines = doc.splitTextToSize(os.observacoes, w - 28);
    doc.text(obsLines, 14, y);
    y += obsLines.length * 3.5 + 4;
  }

  // ═══════════════════ TABELA DE SERVIÇOS ═══════════════════
  section("SERVIÇOS EXECUTADOS");
  if (servicos.length > 0) {
    // Header
    doc.setFillColor(240, 240, 240);
    doc.rect(14, y - 3, w - 28, 6, "F");
    doc.setFont("helvetica", "bold");
    doc.setTextColor(80);
    doc.setFontSize(7);
    doc.text("#", 16, y);
    doc.text("Serviço", 24, y);
    doc.text("Valor", w - 16, y, { align: "right" });
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40);
    doc.setFontSize(8);
    servicos.forEach((s, i) => {
      checkPage(6);
      doc.text(`${i + 1}`, 16, y);
      doc.text(s.nome, 24, y);
      doc.text(`R$ ${(s.preco || 0).toFixed(2)}`, w - 16, y, { align: "right" });
      y += 4.5;
      doc.setDrawColor(230);
      doc.setLineWidth(0.1);
      doc.line(14, y - 1.5, w - 14, y - 1.5);
    });
  } else {
    doc.text("Nenhum serviço registrado", 14, y); y += 5;
  }
  y += 4;

  // ═══════════════════ TABELA DE PEÇAS ═══════════════════
  section("PEÇAS / PRODUTOS UTILIZADOS");
  if (produtos.length > 0) {
    doc.setFillColor(240, 240, 240);
    doc.rect(14, y - 3, w - 28, 6, "F");
    doc.setFont("helvetica", "bold");
    doc.setTextColor(80);
    doc.setFontSize(7);
    doc.text("#", 16, y);
    doc.text("Produto", 24, y);
    doc.text("Qtd", 120, y);
    doc.text("Unit.", 140, y);
    doc.text("Total", w - 16, y, { align: "right" });
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(40);
    doc.setFontSize(8);
    produtos.forEach((p, i) => {
      checkPage(6);
      doc.text(`${i + 1}`, 16, y);
      doc.text(p.nome, 24, y);
      doc.text(`${p.quantidade || 1}`, 122, y);
      doc.text(`R$ ${(p.preco_unitario || 0).toFixed(2)}`, 140, y);
      doc.text(`R$ ${((p.preco_unitario || 0) * (p.quantidade || 1)).toFixed(2)}`, w - 16, y, { align: "right" });
      y += 4.5;
      doc.setDrawColor(230);
      doc.setLineWidth(0.1);
      doc.line(14, y - 1.5, w - 14, y - 1.5);
    });
  } else {
    doc.text("Nenhuma peça utilizada", 14, y); y += 5;
  }
  y += 4;

  // ═══════════════════ RESUMO FINANCEIRO ═══════════════════
  checkPage(35);
  const subtotal = servicos.reduce((s, i) => s + (i.preco || 0), 0) + produtos.reduce((s, i) => s + (i.preco_unitario || 0) * (i.quantidade || 1), 0);
  const descontoTipo = osAny.desconto_tipo || "valor";
  const descontoValor = osAny.desconto_valor || 0;
  const descontoCalc = descontoTipo === "percentual" ? subtotal * (descontoValor / 100) : descontoValor;
  const totalFinal = Math.max(0, subtotal - descontoCalc);

  doc.setFillColor(0, 120, 120);
  doc.rect(14, y - 3, w - 28, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255);
  doc.text("RESUMO FINANCEIRO", 18, y);
  y += 6;

  doc.setTextColor(60);
  doc.setFont("helvetica", "normal");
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

  doc.setDrawColor(0, 120, 120);
  doc.setLineWidth(0.5);
  doc.line(14, y, w - 14, y);
  y += 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(0, 100, 100);
  doc.text(`TOTAL: R$ ${totalFinal.toFixed(2)}`, 14, y);
  // ── Fit-to-one-page (compact tail) ─────────────────────────────
  // Se o final (aprovação/termo/técnico/assinaturas) estiver “sobrando pouco” e
  // acabaria indo para 2ª página só por causa das assinaturas, compactamos essa parte.
  const termoGarantia = osAny.termo_garantia;
  const termoLines = termoGarantia ? doc.splitTextToSize(String(termoGarantia), w - 28) : [];
  const tailNeedNormal =
    10 + // espaço após TOTAL
    28 + // aprovação
    (termoGarantia ? (15 + termoLines.length * 3 + 6) : 0) + // seção termo (estimativa conservadora)
    12 + // info técnico
    30; // assinaturas
  const compactTail = y + tailNeedNormal > pageH - BOTTOM_MARGIN;

  y += compactTail ? 6 : 10;

  // ═══════════════════ APROVAÇÃO DO ORÇAMENTO ═══════════════════
  checkPage(compactTail ? 20 : 28);
  const approvalUrl = `${window.location.origin}/os/${os.numero}`;
  doc.setDrawColor(200, 150, 0);
  doc.setLineWidth(0.3);
  doc.rect(14, y - 3, w - 28, compactTail ? 16 : 22, "S");
  doc.setFontSize(compactTail ? 6.5 : 7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(150, 100, 0);
  doc.text("APROVAÇÃO DO ORÇAMENTO", 18, y);
  y += compactTail ? 3.2 : 4;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100);
  doc.setFontSize(compactTail ? 6.5 : 7);
  doc.text("Declaro que estou ciente dos serviços e valores descritos e autorizo a execução dos reparos.", 18, y);
  y += compactTail ? 4 : 5;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(0, 100, 200);
  doc.setFontSize(compactTail ? 6.5 : 7);
  doc.text("Clique aqui para aprovar ou reprovar o orçamento online:", 18, y);
  const linkText = approvalUrl;
  const linkX = 18;
  y += compactTail ? 3.2 : 4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(compactTail ? 6.5 : 7);
  doc.setTextColor(0, 80, 180);
  doc.textWithLink(linkText, linkX, y, { url: approvalUrl });
  const linkW = doc.getTextWidth(linkText);
  doc.setDrawColor(0, 80, 180);
  doc.setLineWidth(0.2);
  doc.line(linkX, y + 0.5, linkX + linkW, y + 0.5);
  y += compactTail ? 7 : 10;

  // ═══════════════════ TERMO DE GARANTIA ═══════════════════
  if (termoGarantia) {
    checkPage(compactTail ? 18 : 25);
    section("TERMO DE RESPONSABILIDADE E GARANTIA");
    doc.setFontSize(compactTail ? 6.5 : 7);
    doc.setTextColor(80);
    doc.text(termoLines, 14, y);
    y += termoLines.length * (compactTail ? 2.6 : 3) + (compactTail ? 4 : 6);
  }

  // ═══════════════════ INFO TÉCNICO ═══════════════════
  checkPage(12);
  doc.setFontSize(compactTail ? 7.5 : 8);
  doc.setTextColor(60);
  doc.text(`Técnico: ${os.tecnico || "—"}`, 14, y);
  doc.text(`Entrada: ${new Date(os.data_entrada).toLocaleDateString("pt-BR")}`, 80, y);
  doc.text(`Previsão: ${os.previsao ? new Date(os.previsao).toLocaleDateString("pt-BR") : "—"}`, 140, y);
  y += compactTail ? 8 : 10;

  // ═══════════════════ ASSINATURAS ═══════════════════
  checkPage(compactTail ? 24 : 30);
  doc.setDrawColor(150);
  doc.setLineWidth(0.3);
  // Cliente
  doc.line(14, y + (compactTail ? 10 : 12), 90, y + (compactTail ? 10 : 12));
  doc.setFontSize(compactTail ? 7.5 : 8);
  doc.setTextColor(60);
  doc.text("Assinatura do Cliente", 35, y + (compactTail ? 14 : 16));
  doc.setFontSize(compactTail ? 6.5 : 7);
  doc.text(os.cliente_nome, 35, y + (compactTail ? 18 : 20));

  // Técnico
  doc.line(w - 90, y + (compactTail ? 10 : 12), w - 14, y + (compactTail ? 10 : 12));
  doc.setFontSize(compactTail ? 7.5 : 8);
  doc.text("Assinatura do Técnico", w - 70, y + (compactTail ? 14 : 16));
  doc.setFontSize(compactTail ? 6.5 : 7);
  doc.text(os.tecnico || "Responsável técnico", w - 70, y + (compactTail ? 18 : 20));

  y += compactTail ? 20 : 24;



  // ═══════════════════ RODAPÉ ═══════════════════
  doc.setFontSize(6);
  doc.setTextColor(150);
  const rodape = empresa?.rodape_documento || `Documento gerado pelo ${nomeEmpresa}`;
  doc.text(rodape, w / 2, pageH - 8, { align: "center" });

  if (options?.returnBlob) {
    return doc.output("blob");
  }
  doc.save(`${os.numero}.pdf`);
}

export async function gerarPdfOSBlob(
  os: OrdemServico,
  servicos: OsServico[] = [],
  produtos: OsProduto[] = [],
  empresa?: Empresa | null
): Promise<Blob> {
  return gerarPdfOS(os, servicos, produtos, empresa, { returnBlob: true }) as Promise<Blob>;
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
