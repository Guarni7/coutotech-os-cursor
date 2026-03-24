import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MessageCircle,
  Mail,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Copy,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { parseBrazilWhatsAppPhone, buildWhatsAppUrl } from "@/utils/whatsapp";
import type { Empresa } from "@/hooks/useEmpresa";

interface NotifOrdem {
  id: string;
  numero: string;
  cliente_nome: string;
  equipamento: string;
  valor: number | null;
  status: string;
  empresa_id: string | null;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ordem: NotifOrdem | null;
  clienteTelefone?: string | null;
  clienteEmail?: string | null;
  canal: "whatsapp" | "email" | "ambos";
  statusLabel: string;
  empresa: Empresa | null;
}

const STATUS_LABELS: Record<string, string> = {
  finalizado: "Finalizado ✅",
  entregue: "Entregue 📦",
  pronto_retirada: "Pronto para Retirada 🔔",
};

function buildMensagem(params: {
  clienteNome: string;
  osNumero: string;
  equipamento: string;
  statusLabel: string;
  valor: number;
  linkPublico: string;
  empresaNome?: string;
}): string {
  const valorFmt = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(params.valor || 0);

  const empresaLinha = params.empresaNome ? `*${params.empresaNome}*\n` : "";

  return [
    `Olá, *${params.clienteNome}*! 👋`,
    empresaLinha,
    `Sua OS *#${params.osNumero}* foi atualizada!`,
    "",
    `📱 *Equipamento:* ${params.equipamento}`,
    `💰 *Valor final:* ${valorFmt}`,
    `📋 *Status:* ${params.statusLabel}`,
    "",
    "🔗 Acompanhe sua OS aqui:",
    params.linkPublico,
  ].join("\n");
}

async function registrarNotificacao({
  ordemId,
  empresaId,
  canal,
  mensagem,
  destinatario,
  status,
}: {
  ordemId: string;
  empresaId: string;
  canal: string;
  mensagem: string;
  destinatario?: string;
  status: "enviado" | "erro";
}) {
  await supabase.from("os_notificacoes").insert({
    ordem_id: ordemId,
    empresa_id: empresaId,
    canal,
    mensagem,
    destinatario: destinatario || null,
    status,
  });
}

export function NotificacaoFinalizadaDialog({
  open,
  onOpenChange,
  ordem,
  clienteTelefone,
  clienteEmail,
  canal,
  statusLabel,
  empresa,
}: Props) {
  const { toast } = useToast();
  const [whatsappSent, setWhatsappSent] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const linkPublico =
    typeof window !== "undefined"
      ? `${window.location.origin}/os/${ordem?.numero}`
      : `/os/${ordem?.numero}`;

  const mensagemWpp = ordem
    ? buildMensagem({
        clienteNome: ordem.cliente_nome,
        osNumero: ordem.numero,
        equipamento: ordem.equipamento,
        statusLabel: statusLabel || STATUS_LABELS[ordem.status] || ordem.status,
        valor: ordem.valor || 0,
        linkPublico,
        empresaNome: empresa?.nome_fantasia || empresa?.nome,
      })
    : "";

  // Validate channels
  const phoneParsed = clienteTelefone
    ? parseBrazilWhatsAppPhone(clienteTelefone)
    : { ok: false, error: "Telefone não cadastrado." };

  const hasPhone = phoneParsed.ok;
  const hasEmail = !!clienteEmail && clienteEmail.includes("@");

  const wantWhatsapp = canal === "whatsapp" || canal === "ambos";
  const wantEmail = canal === "email" || canal === "ambos";

  // Auto-trigger WhatsApp on open
  useEffect(() => {
    if (!open || !ordem || !wantWhatsapp || !hasPhone || whatsappSent) return;

    const phone = (phoneParsed as any).e164;
    const urlResult = buildWhatsAppUrl(phone, mensagemWpp);
    if (!urlResult.ok) return;

    const win = window.open(urlResult.url, "_blank", "noopener,noreferrer");
    if (win) {
      setWhatsappSent(true);
      registrarNotificacao({
        ordemId: ordem.id,
        empresaId: ordem.empresa_id!,
        canal: "whatsapp",
        mensagem: mensagemWpp,
        destinatario: clienteTelefone || undefined,
        status: "enviado",
      });
    }
    // If popup blocked, user will see the manual button below
  }, [open, ordem]);

  // Auto-trigger email on open
  useEffect(() => {
    if (!open || !ordem || !wantEmail || !hasEmail || emailSent || emailSending) return;
    handleSendEmail();
  }, [open, ordem]);

  const handleSendEmail = async () => {
    if (!ordem || !clienteEmail) return;
    setEmailSending(true);
    setEmailError(null);

    try {
      const { error } = await supabase.functions.invoke("enviar-notificacao-os", {
        body: {
          ordemId: ordem.id,
          clienteEmail,
          clienteNome: ordem.cliente_nome,
          osNumero: ordem.numero,
          equipamento: ordem.equipamento,
          statusLabel: statusLabel || STATUS_LABELS[ordem.status] || ordem.status,
          valor: ordem.valor || 0,
          linkPublico,
          empresaNome: empresa?.nome_fantasia || empresa?.nome || "Empresa",
          empresaEmail: empresa?.email || undefined,
        },
      });

      if (error) throw error;

      setEmailSent(true);
      await registrarNotificacao({
        ordemId: ordem.id,
        empresaId: ordem.empresa_id!,
        canal: "email",
        mensagem: `E-mail enviado para ${clienteEmail}`,
        destinatario: clienteEmail,
        status: "enviado",
      });
      toast({ title: "E-mail enviado!", description: `Notificação enviada para ${clienteEmail}` });
    } catch (err: any) {
      const msg = err?.message || "Erro desconhecido ao enviar e-mail.";
      setEmailError(msg);
      await registrarNotificacao({
        ordemId: ordem.id,
        empresaId: ordem.empresa_id!,
        canal: "email",
        mensagem: `Erro: ${msg}`,
        destinatario: clienteEmail,
        status: "erro",
      });
    } finally {
      setEmailSending(false);
    }
  };

  const handleOpenWhatsApp = () => {
    if (!phoneParsed.ok) return;
    const urlResult = buildWhatsAppUrl((phoneParsed as any).e164, mensagemWpp);
    if (!urlResult.ok) {
      toast({ title: "Erro", description: (urlResult as { ok: false; error: string }).error, variant: "destructive" });
      return;
    }
    window.open(urlResult.url, "_blank", "noopener,noreferrer");
    setWhatsappSent(true);
    if (ordem?.empresa_id) {
      registrarNotificacao({
        ordemId: ordem.id,
        empresaId: ordem.empresa_id,
        canal: "whatsapp",
        mensagem: mensagemWpp,
        destinatario: clienteTelefone || undefined,
        status: "enviado",
      });
    }
  };

  const handleCopyMensagem = async () => {
    await navigator.clipboard.writeText(mensagemWpp);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Mensagem copiada!" });
  };

  if (!ordem) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Notificação ao Cliente
          </DialogTitle>
          <DialogDescription>
            OS <span className="font-mono font-semibold">{ordem.numero}</span> — {statusLabel}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* WhatsApp section */}
          {wantWhatsapp && (
            <div className={`rounded-lg border p-4 space-y-3 ${hasPhone ? "border-emerald-200 bg-emerald-50/50" : "border-destructive/30 bg-destructive/5"}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm font-semibold">WhatsApp</span>
                </div>
                {hasPhone ? (
                  <Badge className="bg-emerald-100 text-emerald-700 border-0 text-[10px]">
                    {clienteTelefone}
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="text-[10px]">
                    Sem telefone
                  </Badge>
                )}
              </div>

              {!hasPhone ? (
                <p className="text-xs text-destructive flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {(phoneParsed as any).error}
                </p>
              ) : (
                <>
                  {whatsappSent ? (
                    <p className="text-xs text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      WhatsApp aberto automaticamente com a mensagem pronta.
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      O WhatsApp não abriu automaticamente (popup bloqueado). Use o botão abaixo.
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="gap-1.5 flex-1" onClick={handleOpenWhatsApp}>
                      <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                      {whatsappSent ? "Abrir novamente" : "Abrir WhatsApp"}
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                    <Button size="sm" variant="ghost" className="gap-1.5" onClick={handleCopyMensagem}>
                      <Copy className="h-3.5 w-3.5" />
                      {copied ? "Copiado!" : "Copiar"}
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Email section */}
          {wantEmail && (
            <div className={`rounded-lg border p-4 space-y-3 ${hasEmail ? "border-blue-200 bg-blue-50/50" : "border-destructive/30 bg-destructive/5"}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-semibold">E-mail</span>
                </div>
                {hasEmail ? (
                  <Badge className="bg-blue-100 text-blue-700 border-0 text-[10px]">
                    {clienteEmail}
                  </Badge>
                ) : (
                  <Badge variant="destructive" className="text-[10px]">
                    Sem e-mail
                  </Badge>
                )}
              </div>

              {!hasEmail ? (
                <p className="text-xs text-destructive flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  E-mail do cliente não cadastrado.
                </p>
              ) : emailSending ? (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Enviando e-mail...
                </p>
              ) : emailSent ? (
                <p className="text-xs text-blue-700 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  E-mail enviado com sucesso para {clienteEmail}.
                </p>
              ) : emailError ? (
                <div className="space-y-2">
                  <p className="text-xs text-destructive flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {emailError}
                  </p>
                  <Button size="sm" variant="outline" onClick={handleSendEmail} className="gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    Tentar novamente
                  </Button>
                </div>
              ) : null}
            </div>
          )}

          {/* Preview da mensagem */}
          {wantWhatsapp && hasPhone && (
            <details className="group">
              <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground transition-colors select-none">
                Ver mensagem gerada ▾
              </summary>
              <pre className="mt-2 text-xs bg-muted rounded-lg p-3 whitespace-pre-wrap break-words font-sans border border-border/50 max-h-40 overflow-y-auto">
                {mensagemWpp}
              </pre>
            </details>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <Button size="sm" onClick={() => onOpenChange(false)}>
            Concluir
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
