import { z } from "zod";

export type WhatsAppPhoneParsed =
  | { ok: true; local: string; e164: string }
  | { ok: false; error: string };

export function digitsOnly(input: string): string {
  return (input || "").replace(/\D/g, "");
}

/**
 * Parses a BR WhatsApp phone number and returns an E.164-like digits-only phone.
 * Accepts:
 * - 10/11 digits (DDD + number)
 * - 55 + 10/11 digits
 */
export function parseBrazilWhatsAppPhone(input: string): WhatsAppPhoneParsed {
  const raw = digitsOnly(input);
  if (!raw) return { ok: false, error: "Informe o número de telefone." };

  let local = raw;
  if (raw.startsWith("55") && (raw.length === 12 || raw.length === 13)) {
    local = raw.slice(2);
  }

  // Basic BR validation
  const schema = z
    .string()
    .regex(/^\d+$/, "Telefone deve conter apenas números")
    .refine((v) => v.length === 10 || v.length === 11, {
      message: "Use DDD + número (10 ou 11 dígitos)",
    })
    .refine((v) => {
      const ddd = Number(v.slice(0, 2));
      return ddd >= 11 && ddd <= 99;
    }, "DDD inválido");

  const parsed = schema.safeParse(local);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues?.[0]?.message || "Telefone inválido para WhatsApp" };
  }

  return { ok: true, local, e164: `55${local}` };
}

/** Display formatter: supports local (10/11) or 55+local (12/13). */
export function formatBrazilPhoneDisplay(input: string): string {
  const d = digitsOnly(input);
  const has55 = d.startsWith("55") && d.length > 11;
  const local = has55 ? d.slice(2, 13) : d.slice(0, 11);

  const fmtLocal = (() => {
    if (local.length <= 2) return local.length ? `(${local}` : "";
    if (local.length <= 6) return `(${local.slice(0, 2)}) ${local.slice(2)}`;
    if (local.length <= 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  })();

  return has55 ? `+55 ${fmtLocal}` : fmtLocal;
}

export function buildWhatsAppUrl(e164Digits: string, message: string): { ok: true; url: string } | { ok: false; error: string } {
  const phone = digitsOnly(e164Digits);
  if (!phone) return { ok: false, error: "Telefone inválido para WhatsApp" };

  // wa.me expects digits only (no +)
  if (!/^\d{8,15}$/.test(phone)) return { ok: false, error: "Telefone inválido para WhatsApp" };

  try {
    const text = encodeURIComponent(message || "");
    return { ok: true, url: `https://wa.me/${phone}?text=${text}` };
  } catch {
    return { ok: false, error: "Não foi possível gerar o link do WhatsApp" };
  }
}

export function buildOrcamentoWhatsAppMessage(params: {
  clienteNome: string;
  osNumero: string;
  valor: number;
  link: string;
  empresaNome?: string;
}): string {
  const valorFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(params.valor || 0);
  const empresaLinha = params.empresaNome ? `\n${params.empresaNome}` : "";

  return [
    `Olá, ${params.clienteNome || "cliente"}!${empresaLinha}`,
    "",
    `Seu orçamento da Ordem de Serviço #${params.osNumero} está pronto.`,
    "",
    `Valor: ${valorFmt}`,
    "",
    "Acesse aqui:",
    params.link,
  ].join("\n");
}
