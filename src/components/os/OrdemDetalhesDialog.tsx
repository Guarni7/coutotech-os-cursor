import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Printer,
  Loader2,
  Building2,
  Phone,
  MapPin,
  FileText,
  Shield,
  CheckCircle2,
  MessageCircle,
  Link2,
  FileDown,
  Copy,
  PhoneCall,
  AlertCircle,
  TrendingUp,
} from "lucide-react";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useOrdemDetalhes } from "@/hooks/useOrdensData";
import { gerarPdfOS, gerarPdfOSBlob } from "@/utils/gerarPdfOS";
import { useEmpresa } from "@/hooks/useEmpresa";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  buildOrcamentoWhatsAppMessage,
  buildWhatsAppUrl,
  formatBrazilPhoneDisplay,
  parseBrazilWhatsAppPhone,
} from "@/utils/whatsapp";

const statusLabels: Record<string, { label: string; cls: string }> = {
  recebido: { label: "Recebido", cls: "bg-primary/15 text-primary" },
  analise: { label: "Em Análise", cls: "bg-blue-100 text-blue-700" },
  aguardando_aprovacao: { label: "Aguardando Aprovação", cls: "bg-amber-100 text-amber-700" },
  manutencao: { label: "Em Manutenção", cls: "bg-cyan-100 text-cyan-700" },
  finalizado: { label: "Finalizado", cls: "bg-emerald-100 text-emerald-700" },
  aberta: { label: "Aberta", cls: "bg-primary/15 text-primary" },
  andamento: { label: "Em Andamento", cls: "bg-cyan-100 text-cyan-700" },
  aguardando: { label: "Aguardando Peça", cls: "bg-amber-100 text-amber-700" },
  finalizada: { label: "Finalizada", cls: "bg-emerald-100 text-emerald-700" },
  entregue: { label: "Entregue", cls: "bg-muted text-muted-foreground" },
};

const statusSteps = ["recebido", "analise", "aguardando_aprovacao", "manutencao", "finalizado"];
const statusStepLabels = ["Recebido", "Em Análise", "Aguard. Aprovação", "Em Manutenção", "Finalizado"];

type WhatsAppAction = "link" | "pdf";

interface Props {
  ordemId: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function OrdemDetalhesDialog({ ordemId, open, onOpenChange }: Props) {
  const { data, isLoading } = useOrdemDetalhes(open ? ordemId : null);
  const { data: empresa } = useEmpresa();
  const { toast } = useToast();
  const qc = useQueryClient();

  // WhatsApp/PDF flow states
  const [sendingPdf, setSendingPdf] = useState(false);

  type PdfFlowStep = "idle" | "gerando_pdf" | "salvando_arquivo" | "preparando_whatsapp" | "pronto" | "erro";
  const [pdfFlowOpen, setPdfFlowOpen] = useState(false);
  const [pdfFlowStep, setPdfFlowStep] = useState<PdfFlowStep>("idle");
  const [pdfFlowError, setPdfFlowError] = useState<string | null>(null);
  const [pdfFlowPdfUrl, setPdfFlowPdfUrl] = useState<string>("");
  const [pdfFlowWhatsUrl, setPdfFlowWhatsUrl] = useState<string>("");
  const [pdfFlowMessage, setPdfFlowMessage] = useState<string>("");
  const [pdfFlowDebug, setPdfFlowDebug] = useState<Record<string, any> | null>(null);
  const pdfFlowPhoneE164Ref = useRef<string | null>(null);

  // Phone capture modal state
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [savingPhone, setSavingPhone] = useState(false);
  const [saveToClient, setSaveToClient] = useState(true);

  const pendingAction = useRef<WhatsAppAction | null>(null);

  if (!open) return null;

  const ordem = data?.ordem as any;
  const servicos = data?.servicos || [];
  const produtos = data?.produtos || [];
  const cfg = ordem ? statusLabels[ordem.status] : null;
  const currentStepIdx = ordem ? statusSteps.indexOf(ordem.status) : -1;

  const telefoneClienteRaw = ((ordem?.cliente_telefone as string) || (data?.clienteTelefone as string) || "").replace(/\D/g, "");

  function calcularResumoFinanceiro() {
    const subtotal =
      servicos.reduce((s: number, i: any) => s + (i.preco || 0), 0) +
      produtos.reduce((s: number, i: any) => s + (i.preco_unitario || 0) * (i.quantidade || 1), 0);

    const descontoTipo = ordem?.desconto_tipo || "valor";
    const descontoValor = ordem?.desconto_valor || 0;
    const descontoCalc = descontoTipo === "percentual" ? subtotal * (descontoValor / 100) : descontoValor;
    const total = Math.max(0, subtotal - descontoCalc);
    return { subtotal, descontoTipo, descontoValor, descontoCalc, total };
  }

  const resumoFinanceiro = ordem ? calcularResumoFinanceiro() : { subtotal: 0, descontoTipo: "valor", descontoValor: 0, descontoCalc: 0, total: 0 };

  function isValidHttpUrl(url: string): boolean {
    try {
      const u = new URL(url);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }

  async function copyToClipboardSafe(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  function showWhatsAppError(title: string, description?: string) {
    toast({ title, description, variant: "destructive" });
  }

  function buildMensagem(link: string) {
    return buildOrcamentoWhatsAppMessage({
      clienteNome: ordem?.cliente_nome || "",
      osNumero: ordem?.numero || "",
      valor: resumoFinanceiro.total,
      link,
      empresaNome: empresa?.nome_fantasia || empresa?.nome || undefined,
    });
  }

  function abrirNovaAba(url: string) {
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) {
      void copyToClipboardSafe(url);
      toast({
        title: "Popup bloqueado",
        description: "Não foi possível abrir automaticamente. Copiamos o link para você colar no navegador.",
        variant: "destructive",
      });
    }
  }

  function montarUrlWhatsApp(e164: string, link: string) {
    const message = buildMensagem(link);
    const res = buildWhatsAppUrl(e164, message);
    if (res.ok === false) return { ok: false as const, error: res.error };
    return { ok: true as const, url: res.url, message };
  }

  async function enviarWhatsAppLink(e164: string, link: string) {
    const urlRes = montarUrlWhatsApp(e164, link);
    if (!urlRes.ok) {
      showWhatsAppError("Não foi possível gerar o link do WhatsApp", urlRes.error);
      return;
    }
    abrirNovaAba(urlRes.url);
  }

  async function gerarPdfPublicoUrl(debug: Record<string, any>) {
    console.info("[WhatsAppPDF] Gerando PDF…", { os: ordem?.numero });
    const blob = await gerarPdfOSBlob(ordem, servicos, produtos, empresa);
    debug.pdf_blob_size = blob?.size ?? 0;

    // Evita PDF vazio
    if (!blob || blob.size < 1024) {
      throw new Error("Não foi possível gerar o PDF do orçamento (arquivo vazio). ");
    }

    const fileName = `${ordem.numero}-${Date.now()}.pdf`;
    const filePath = `${ordem.empresa_id}/${fileName}`;
    debug.storage_path = filePath;

    setPdfFlowStep("salvando_arquivo");
    console.info("[WhatsAppPDF] Upload no storage…", { filePath, size: blob.size });
    const { error: uploadError } = await supabase.storage
      .from("os-pdfs")
      .upload(filePath, blob, { contentType: "application/pdf", upsert: false });
    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage.from("os-pdfs").getPublicUrl(filePath);
    const pdfUrl = urlData.publicUrl;

    debug.public_url = pdfUrl;
    console.info("[WhatsAppPDF] URL pública gerada", { pdfUrl });

    if (!pdfUrl) throw new Error("Não foi possível obter a URL pública do PDF");
    if (!isValidHttpUrl(pdfUrl)) throw new Error("URL pública do PDF inválida");

    return pdfUrl;
  }

  function startPdfFlow(e164: string) {
    pdfFlowPhoneE164Ref.current = e164;

    setPdfFlowOpen(true);
    setPdfFlowStep("gerando_pdf");
    setPdfFlowError(null);
    setPdfFlowPdfUrl("");
    setPdfFlowWhatsUrl("");
    setPdfFlowMessage("");
    setPdfFlowDebug(null);

    setSendingPdf(true);
    void preparePdfFlow(e164);
  }

  async function preparePdfFlow(e164: string) {
    const debug: Record<string, any> = {
      os_numero: ordem?.numero,
      empresa_id: ordem?.empresa_id,
      phone_e164: e164,
      created_at: new Date().toISOString(),
    };

    try {
      setPdfFlowStep("gerando_pdf");
      const pdfUrl = await gerarPdfPublicoUrl(debug);
      setPdfFlowPdfUrl(pdfUrl);

      setPdfFlowStep("preparando_whatsapp");
      const waRes = montarUrlWhatsApp(e164, pdfUrl);
      if (!waRes.ok) throw new Error(waRes.error);

      debug.whatsapp_message = waRes.message;
      debug.whatsapp_url = waRes.url;

      console.info("[WhatsAppPDF] Mensagem final", { message: waRes.message });
      console.info("[WhatsAppPDF] Link final", { url: waRes.url });

      setPdfFlowMessage(waRes.message);
      setPdfFlowWhatsUrl(waRes.url);
      setPdfFlowDebug(debug);
      setPdfFlowStep("pronto");

      // Tenta abrir automaticamente; se bloquear, o modal mostra o botão.
      const opened = window.open(waRes.url, "_blank", "noopener,noreferrer");
      if (opened) {
        setPdfFlowOpen(false);
      } else {
        toast({ title: "WhatsApp pronto", description: "Clique em \"Abrir WhatsApp\" para enviar." });
      }
    } catch (err: any) {
      const msg = err?.message || "Não foi possível gerar o PDF do orçamento";
      console.error("[WhatsAppPDF] Erro", err, debug);
      setPdfFlowDebug(debug);
      setPdfFlowError(msg);
      setPdfFlowStep("erro");
      toast({ title: "Erro no envio do PDF", description: msg, variant: "destructive" });
    } finally {
      setSendingPdf(false);
    }
  }
  // Called when clicking a WhatsApp action — checks phone first
  function triggerWhatsApp(action: WhatsAppAction) {
    if (!telefoneClienteRaw) {
      pendingAction.current = action;
      setPhoneInput("");
      setPhoneError("");
      setSaveToClient(!!ordem?.cliente_id);
      setPhoneModalOpen(true);
      return;
    }

    const phoneParsed = parseBrazilWhatsAppPhone(telefoneClienteRaw);
    if (phoneParsed.ok === false) {
      showWhatsAppError("Telefone inválido para WhatsApp", phoneParsed.error);
      return;
    }

    const linkOs = `${window.location.origin}/os/${ordem.numero}`;

    if (action === "link") {
      // link é rápido; abre direto (sem aba em branco)
      void enviarWhatsAppLink(phoneParsed.e164, linkOs);
      return;
    }

    // PDF do orçamento: abre modal e só abre o WhatsApp quando tudo estiver pronto
    startPdfFlow(phoneParsed.e164);
  }

  async function handleSavePhone() {
    const phoneParsed = parseBrazilWhatsAppPhone(phoneInput);
    if (phoneParsed.ok === false) {
      setPhoneError(phoneParsed.error || "Telefone inválido para WhatsApp");
      return;
    }

    const localDigits = phoneParsed.local; // salva sem DDI
    const action = pendingAction.current;

    // NÃO abre aba em branco: para PDF, vamos mostrar progresso no modal.

    setPhoneError("");
    setSavingPhone(true);

    try {
      const { error: osErr } = await supabase
        .from("ordens_servico")
        .update({ cliente_telefone: localDigits })
        .eq("id", ordem.id);
      if (osErr) throw osErr;

      if (ordem.cliente_id && saveToClient) {
        const { error: cliErr } = await supabase.from("clientes").update({ telefone: localDigits }).eq("id", ordem.cliente_id);
        if (cliErr) throw cliErr;
      }

      qc.invalidateQueries({ queryKey: ["ordem_detalhes", ordemId] });

      toast({ title: "Telefone salvo!", description: `${formatBrazilPhoneDisplay(localDigits)} atualizado com sucesso.` });
      setPhoneModalOpen(false);

      pendingAction.current = null;

      if (action) {
        const linkOs = `${window.location.origin}/os/${ordem.numero}`;
        if (action === "link") {
          await enviarWhatsAppLink(phoneParsed.e164, linkOs);
        } else {
          startPdfFlow(phoneParsed.e164);
        }
      }
    } catch (err: any) {
      showWhatsAppError("Erro ao salvar telefone", err.message);
    } finally {
      setSavingPhone(false);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="space-y-0 pb-0">
            <DialogTitle className="sr-only">Detalhes da OS</DialogTitle>
            <DialogDescription className="sr-only">Detalhes completos da ordem de serviço</DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : ordem ? (
            <div className="space-y-5 -mt-2">
              {/* Cabeçalho da Empresa */}
              <div className="flex items-start justify-between border-b border-border pb-4">
                <div className="flex items-start gap-3">
                  {empresa?.logo_url ? (
                    <img src={empresa.logo_url} alt="Logo" className="h-14 w-14 rounded-lg object-contain border border-border/50 bg-background p-1" />
                  ) : (
                    <div className="h-14 w-14 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Building2 className="h-7 w-7 text-primary" />
                    </div>
                  )}
                  <div>
                    <h2 className="font-bold text-base">{empresa?.nome_fantasia || empresa?.nome || "Coutotech-OS"}</h2>
                    {empresa?.cnpj && <p className="text-xs text-muted-foreground">CNPJ: {empresa.cnpj}</p>}
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                      {empresa?.telefone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{empresa.telefone}</span>}
                      {empresa?.celular && <span>{empresa.celular}</span>}
                    </div>
                    {(empresa?.endereco || empresa?.cidade) && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3" />
                        {[empresa?.endereco, empresa?.bairro, empresa?.cidade && empresa?.estado ? `${empresa.cidade}-${empresa.estado}` : empresa?.cidade, empresa?.cep].filter(Boolean).join(", ")}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono text-xl font-bold text-primary">{ordem.numero}</p>
                  {cfg && <Badge variant="secondary" className={`mt-1 ${cfg.cls}`}>{cfg.label}</Badge>}
                </div>
              </div>

              {/* Status Progress */}
              {currentStepIdx >= 0 && (
                <div className="flex items-center justify-between gap-1">
                  {statusSteps.map((step, i) => (
                    <div key={step} className="flex-1 flex flex-col items-center gap-1">
                      <div className={`h-2 w-full rounded-full ${i <= currentStepIdx ? "bg-primary" : "bg-muted"}`} />
                      <span className={`text-[9px] text-center leading-tight ${i <= currentStepIdx ? "text-primary font-semibold" : "text-muted-foreground"}`}>
                        {statusStepLabels[i]}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Dados do Cliente */}
              <Section title="Dados do Cliente" icon={<FileText className="h-3.5 w-3.5" />}>
                <Field label="Nome" value={ordem.cliente_nome} />
                <Field label="Telefone" value={telefoneClienteRaw ? formatBrazilPhoneDisplay(telefoneClienteRaw) : "—"} />
              </Section>

              {/* Equipamento */}
              <Section title="Equipamento" icon={<FileText className="h-3.5 w-3.5" />}>
                <Field label="Equipamento" value={ordem.equipamento} />
                <Field label="Marca" value={ordem.marca || "—"} />
                <Field label="Modelo" value={ordem.modelo || "—"} />
                <Field label="Nº de Série" value={ordem.numero_serie || "—"} />
                <div className="col-span-2"><Field label="Acessórios Recebidos" value={ordem.acessorios || "Nenhum informado"} /></div>
                {ordem.senha_equipamento && <Field label="Senha do Equipamento" value={ordem.senha_equipamento} />}
                <div className="col-span-2"><Field label="Defeito Relatado" value={ordem.defeito} /></div>
              </Section>

              {ordem.diagnostico && (
                <Section title="Diagnóstico Técnico">
                  <div className="col-span-2">
                    <p className="text-sm bg-blue-50 dark:bg-blue-950/30 rounded-md p-3 border border-blue-200/50 dark:border-blue-800/50">{ordem.diagnostico}</p>
                  </div>
                </Section>
              )}
              {ordem.observacoes && (
                <Section title="Observações">
                  <div className="col-span-2">
                    <p className="text-sm bg-muted/50 rounded-md p-3">{ordem.observacoes}</p>
                  </div>
                </Section>
              )}

              {/* Serviços */}
              <Section title="Serviços Executados">
                {servicos.length > 0 ? (
                  <div className="col-span-2 rounded-md border border-border/50 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">#</th>
                          <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Serviço</th>
                          <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Valor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {servicos.map((s, i) => (
                          <tr key={s.id} className="border-t border-border/30">
                            <td className="py-2 px-3 text-xs text-muted-foreground">{i + 1}</td>
                            <td className="py-2 px-3">{s.nome}</td>
                            <td className="py-2 px-3 text-right font-mono">R$ {(s.preco || 0).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="text-sm text-muted-foreground col-span-2">Nenhum serviço registrado</p>}
              </Section>

              {/* Peças */}
              <Section title="Peças / Produtos">
                {produtos.length > 0 ? (
                  <div className="col-span-2 rounded-md border border-border/50 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-muted/50">
                          <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">#</th>
                          <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Produto</th>
                          <th className="text-center py-2 px-3 text-xs font-medium text-muted-foreground">Qtd</th>
                          <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Unit.</th>
                          <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {produtos.map((p, i) => (
                          <tr key={p.id} className="border-t border-border/30">
                            <td className="py-2 px-3 text-xs text-muted-foreground">{i + 1}</td>
                            <td className="py-2 px-3">{p.nome}</td>
                            <td className="py-2 px-3 text-center">{p.quantidade || 1}</td>
                            <td className="py-2 px-3 text-right font-mono">R$ {(p.preco_unitario || 0).toFixed(2)}</td>
                            <td className="py-2 px-3 text-right font-mono">R$ {((p.preco_unitario || 0) * (p.quantidade || 1)).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="text-sm text-muted-foreground col-span-2">Nenhuma peça utilizada</p>}
              </Section>

              {/* Resumo Financeiro */}
              {(() => {
                const subtotal = servicos.reduce((s, i) => s + (i.preco || 0), 0) + produtos.reduce((s, i) => s + (i.preco_unitario || 0) * (i.quantidade || 1), 0);
                const descontoTipo = ordem.desconto_tipo || "valor";
                const descontoValor = ordem.desconto_valor || 0;
                const descontoCalc = descontoTipo === "percentual" ? subtotal * (descontoValor / 100) : descontoValor;
                const total = Math.max(0, subtotal - descontoCalc);

                // Profit calculation: use preco_custo from product catalog
                const custoProdutos = produtos.reduce((s: number, p: any) => {
                  // preco_unitario is the sale price charged to client
                  // We need to look up the cost price - use produto_id to find it
                  // For now use 0 as fallback (cost data comes from produtos table)
                  return s;
                }, 0);

                return (
                  <div className="rounded-lg border-2 border-primary/20 bg-primary/5 p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-primary uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Resumo Financeiro
                    </h3>
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>Subtotal</span>
                      <span className="font-mono">R$ {subtotal.toFixed(2)}</span>
                    </div>
                    {descontoCalc > 0 && (
                      <div className="flex justify-between text-sm text-emerald-600">
                        <span>Desconto {descontoTipo === "percentual" ? `(${descontoValor}%)` : ""}</span>
                        <span className="font-mono">- R$ {descontoCalc.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="border-t border-primary/20 pt-2 flex justify-between">
                      <span className="font-bold text-base">TOTAL</span>
                      <span className="text-xl font-bold font-mono text-primary">R$ {total.toFixed(2)}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Lucro da OS */}
              {ordem.faturado && data?.produtosCusto != null && (() => {
                const receitaServicos = servicos.reduce((s: number, i: any) => s + (i.preco || 0), 0);
                const receitaProdutos = produtos.reduce((s: number, i: any) => s + (i.preco_unitario || 0) * (i.quantidade || 1), 0);
                const descontoTipo = ordem.desconto_tipo || "valor";
                const descontoValor = ordem.desconto_valor || 0;
                const subtotal = receitaServicos + receitaProdutos;
                const descontoCalc = descontoTipo === "percentual" ? subtotal * (descontoValor / 100) : descontoValor;
                const receita = Math.max(0, subtotal - descontoCalc);
                const custo = data.produtosCusto as number;
                const lucro = receita - custo;
                const margem = receita > 0 ? (lucro / receita) * 100 : 0;
                return (
                  <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <TrendingUp className="h-3.5 w-3.5" /> Análise de Lucro
                    </h3>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Receita total</span>
                      <span className="font-mono text-emerald-600">R$ {receita.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Custo produtos</span>
                      <span className="font-mono text-destructive">R$ {custo.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-border pt-2 flex justify-between">
                      <span className="font-semibold">Lucro</span>
                      <span className={`font-bold font-mono ${lucro >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                        R$ {lucro.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Margem</span>
                      <span className={`font-mono font-semibold ${margem >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                        {margem.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Aprovação */}
              <div className="bg-amber-50 dark:bg-amber-950/20 rounded-lg p-4 border border-amber-200/50 dark:border-amber-800/50">
                <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider mb-2">Aprovação do Orçamento</h3>
                <p className="text-sm text-amber-700/80 dark:text-amber-400/80">
                  Declaro que estou ciente dos serviços e valores descritos acima e <strong>autorizo a execução</strong> dos reparos conforme orçamento apresentado.
                </p>
              </div>

              {/* Garantia */}
              {ordem.termo_garantia && (
                <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Shield className="h-3.5 w-3.5" /> Termo de Responsabilidade e Garantia
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{ordem.termo_garantia}</p>
                </div>
              )}

              {/* Informações */}
              <Section title="Informações">
                <Field label="Técnico" value={ordem.tecnico || "—"} />
                <Field label="Data de Entrada" value={new Date(ordem.data_entrada).toLocaleDateString("pt-BR")} />
                <Field label="Previsão" value={ordem.previsao ? new Date(ordem.previsao).toLocaleDateString("pt-BR") : "—"} />
                {ordem.data_conclusao && <Field label="Conclusão" value={new Date(ordem.data_conclusao).toLocaleDateString("pt-BR")} />}
              </Section>

              {/* Assinaturas */}
              <div className="grid grid-cols-2 gap-8 pt-4">
                <div className="text-center">
                  <div className="border-t border-foreground/30 pt-2 mt-8">
                    <p className="text-xs font-medium">Assinatura do Cliente</p>
                    <p className="text-[10px] text-muted-foreground">{ordem.cliente_nome}</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="border-t border-foreground/30 pt-2 mt-8">
                    <p className="text-xs font-medium">Assinatura do Técnico</p>
                    <p className="text-[10px] text-muted-foreground">{ordem.tecnico || "Responsável técnico"}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline" className="gap-1.5 text-emerald-600 border-emerald-300 hover:bg-emerald-50">
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                      {sendingPdf && <Loader2 className="h-3 w-3 animate-spin" />}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => triggerWhatsApp("link")}>
                      <Link2 className="h-4 w-4 mr-2" />
                      Enviar link de acompanhamento
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        const linkOs = `${window.location.origin}/os/${ordem.numero}`;
                        navigator.clipboard.writeText(linkOs);
                        toast({ title: "Link copiado!", description: linkOs });
                      }}
                    >
                      <Copy className="h-4 w-4 mr-2" />
                      Copiar link da OS
                    </DropdownMenuItem>
                    <DropdownMenuItem disabled={sendingPdf} onClick={() => triggerWhatsApp("pdf")}>
                      <FileDown className="h-4 w-4 mr-2" />
                      Enviar PDF do orçamento
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => gerarPdfOS(ordem, servicos, produtos, empresa)}>
                  <Printer className="h-3.5 w-3.5" />Exportar PDF
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-center py-8 text-muted-foreground">Ordem não encontrada.</p>
          )}
        </DialogContent>
      </Dialog>

      {/* Phone Capture Modal */}
      <Dialog open={phoneModalOpen} onOpenChange={(v) => { if (!savingPhone) { setPhoneModalOpen(v); pendingAction.current = null; } }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-emerald-600" />
              Adicionar telefone para WhatsApp
            </DialogTitle>
            <DialogDescription>
              O cliente <strong>{data?.ordem?.cliente_nome}</strong> não possui telefone cadastrado. Informe o número para continuar o envio.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="phone-input">Telefone / WhatsApp</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="phone-input"
                  placeholder="(11) 99999-9999"
                  className="pl-9"
                  value={phoneInput}
                  inputMode="tel"
                  autoFocus
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, "").slice(0, 13);
                    setPhoneInput(formatBrazilPhoneDisplay(raw));

                    if (phoneError) {
                      const parsed = parseBrazilWhatsAppPhone(raw);
                      if (parsed.ok) setPhoneError("");
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSavePhone();
                  }}
                />
              </div>
              {phoneError && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />{phoneError}
                </p>
              )}
              {!phoneError && parseBrazilWhatsAppPhone(phoneInput).ok && (
                <p className="text-xs text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />Formato válido para WhatsApp
                </p>
              )}
            </div>

            {data?.ordem?.cliente_id ? (
              <div className="space-y-2">
                <div className="flex items-start gap-2 rounded-md bg-muted/50 p-2.5">
                  <Checkbox
                    id="save-to-client"
                    checked={saveToClient}
                    onCheckedChange={(v) => setSaveToClient(Boolean(v))}
                    disabled={savingPhone}
                  />
                  <div className="space-y-0.5">
                    <Label htmlFor="save-to-client" className="text-xs">
                      Salvar também no cadastro do cliente
                    </Label>
                    <p className="text-xs text-muted-foreground">Recomendado para não pedir novamente.</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground bg-muted/50 rounded-md p-2.5">
                  O telefone será salvo no cadastro da OS{saveToClient ? " e do cliente" : ""}.
                </p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground bg-muted/50 rounded-md p-2.5">
                O telefone será salvo no cadastro da OS.
              </p>
            )}

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                size="sm"
                disabled={savingPhone}
                onClick={() => { setPhoneModalOpen(false); pendingAction.current = null; }}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={savingPhone}
                onClick={handleSavePhone}
              >
                {savingPhone ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageCircle className="h-3.5 w-3.5" />}
                Salvar e enviar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* PDF Flow Modal */}
      <Dialog
        open={pdfFlowOpen}
        onOpenChange={(v) => {
          if (!sendingPdf) setPdfFlowOpen(v);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileDown className="h-4 w-4" />
              Enviar PDF do orçamento por WhatsApp
            </DialogTitle>
            <DialogDescription>
              {pdfFlowStep === "gerando_pdf" && "Gerando PDF do orçamento…"}
              {pdfFlowStep === "salvando_arquivo" && "Salvando arquivo no servidor…"}
              {pdfFlowStep === "preparando_whatsapp" && "Preparando envio no WhatsApp…"}
              {pdfFlowStep === "pronto" && "PDF gerado com sucesso! Você pode visualizar, copiar o link ou enviar pelo WhatsApp."}
              {pdfFlowStep === "erro" && "Ocorreu um erro ao preparar o envio."}
              {pdfFlowStep === "idle" && ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            {pdfFlowStep !== "pronto" && pdfFlowStep !== "erro" && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-4 justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span>
                  {pdfFlowStep === "gerando_pdf" && "Gerando PDF…"}
                  {pdfFlowStep === "salvando_arquivo" && "Salvando no servidor…"}
                  {pdfFlowStep === "preparando_whatsapp" && "Preparando WhatsApp…"}
                </span>
              </div>
            )}

            {pdfFlowStep === "erro" && (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm space-y-2">
                <p className="font-medium flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 text-destructive" />
                  Erro ao enviar PDF
                </p>
                <p className="text-muted-foreground">{pdfFlowError || "Não foi possível gerar o PDF do orçamento"}</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-2"
                  onClick={() => {
                    if (pdfFlowPhoneE164Ref.current) {
                      startPdfFlow(pdfFlowPhoneE164Ref.current);
                    }
                  }}
                >
                  Tentar novamente
                </Button>
              </div>
            )}

            {pdfFlowStep === "pronto" && (
              <div className="space-y-3">
                <div className="rounded-md border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-800/50 p-3">
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mb-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    PDF gerado e salvo com sucesso
                  </p>
                  <p className="text-xs text-muted-foreground break-all font-mono">{pdfFlowPdfUrl}</p>
                </div>

                <div className="flex flex-wrap gap-2 justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => {
                      if (!pdfFlowPdfUrl) return;
                      abrirNovaAba(pdfFlowPdfUrl);
                    }}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Visualizar PDF
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={async () => {
                      if (!pdfFlowPdfUrl) return;
                      const ok = await copyToClipboardSafe(pdfFlowPdfUrl);
                      toast({ title: ok ? "Link do PDF copiado!" : "Não foi possível copiar" });
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copiar link do PDF
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => {
                      if (!pdfFlowWhatsUrl) {
                        showWhatsAppError("Não foi possível gerar o link do WhatsApp");
                        return;
                      }
                      abrirNovaAba(pdfFlowWhatsUrl);
                    }}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Abrir WhatsApp
                  </Button>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <Button variant="outline" size="sm" disabled={sendingPdf} onClick={() => setPdfFlowOpen(false)}>
                Fechar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Section({ title, children, icon }: { title: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
        {icon}{title}
      </h3>
      <div className="grid grid-cols-2 gap-3">{children}</div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs mb-0.5">{label}</p>
      <p className="font-medium text-sm">{value}</p>
    </div>
  );
}
