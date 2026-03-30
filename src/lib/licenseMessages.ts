/**
 * Maps license error codes (from license-service / Supabase) to user-facing copy.
 * Prefer codes over parsing free-text errors — codes are stable across releases.
 */

export type LicenseErrorCode =
  | "LICENSE_NOT_FOUND"
  | "LICENSE_EXPIRED"
  | "LICENSE_REVOKED"
  | "LICENSE_BOUND_OTHER_MACHINE"
  | "LICENSE_BOUND_OTHER_HOST"
  | "LICENSE_SERVER_UNAVAILABLE"
  | "LICENSE_SERVER_ERROR"
  | "INVALID_SERVER_RESPONSE"
  | "LICENSE_INVALID"
  | "OFFLINE_REQUIRED"
  | "LICENSE_FORMAT_INVALID"
  | "LICENSE_SIGNATURE_INVALID"
  | "LICENSE_WRONG_MACHINE"
  | "NETWORK_ERROR"
  | "INVALID_RESPONSE"
  | "UNKNOWN";

export type LicenseMessageSeverity = "error" | "warning" | "info";

export interface LicenseUserMessage {
  title: string;
  description: string;
  hint?: string;
  severity: LicenseMessageSeverity;
}

const CODE_MAP: Record<string, Omit<LicenseUserMessage, "hint"> & { hint?: string }> = {
  LICENSE_NOT_FOUND: {
    title: "Chave não encontrada",
    description:
      "Não encontramos esta chave no sistema de licenças. Confira se copiou a chave completa (formato CTOS-XXXX-XXXX-XXXX).",
    hint: "Evite espaços no início ou fim. Se a chave estiver correta, contate o suporte.",
    severity: "error",
  },
  LICENSE_EXPIRED: {
    title: "Licença expirada",
    description: "O prazo desta licença terminou. É necessário renovar para continuar usando o sistema.",
    severity: "error",
  },
  LICENSE_REVOKED: {
    title: "Licença revogada",
    description: "Esta licença foi desativada. Entre em contato com quem forneceu o sistema.",
    severity: "error",
  },
  LICENSE_BOUND_OTHER_MACHINE: {
    title: "Licença já usada em outra máquina",
    description:
      "Esta chave já foi ativada em outro equipamento. Cada licença é válida para um único hardware.",
    hint: "Use a aba Offline se o administrador gerou um arquivo específico para este computador, ou solicite o reset da licença.",
    severity: "error",
  },
  LICENSE_BOUND_OTHER_HOST: {
    title: "Licença vinculada a outro servidor",
    description:
      "Esta licença está associada a outra instalação do Coutotech-OS. Não é possível reutilizar a mesma chave em servidores diferentes.",
    severity: "error",
  },
  LICENSE_SERVER_UNAVAILABLE: {
    title: "Servidor de licenças indisponível",
    description:
      "Não foi possível contatar o servidor de validação. Pode ser uma falha de internet ou manutenção temporária.",
    hint: "Tente de novo em alguns minutos ou use a ativação offline, se disponível.",
    severity: "warning",
  },
  OFFLINE_REQUIRED: {
    title: "Servidor de licenças indisponível",
    description:
      "A validação online não está acessível no momento. Você pode tentar a ativação offline com o código fornecido pelo administrador.",
    severity: "warning",
  },
  LICENSE_SERVER_ERROR: {
    title: "Erro no servidor de licenças",
    description: "O servidor respondeu com erro ao validar a chave. Tente novamente em instantes.",
    severity: "error",
  },
  INVALID_SERVER_RESPONSE: {
    title: "Resposta inválida do servidor",
    description: "Não foi possível interpretar a resposta do servidor de licenças.",
    hint: "Atualize a página, tente de novo ou use ativação offline.",
    severity: "warning",
  },
  LICENSE_INVALID: {
    title: "Não foi possível ativar",
    description: "A chave não pôde ser validada no momento.",
    severity: "error",
  },
  LICENSE_FORMAT_INVALID: {
    title: "Formato de licença inválido",
    description: "O conteúdo colado não é uma licença offline válida. Cole o bloco completo fornecido pelo administrador.",
    severity: "error",
  },
  LICENSE_SIGNATURE_INVALID: {
    title: "Licença offline inválida",
    description: "A assinatura digital desta licença não confere. O arquivo pode estar corrompido ou adulterado.",
    severity: "error",
  },
  LICENSE_WRONG_MACHINE: {
    title: "Licença de outra máquina",
    description: "Este arquivo de licen offline foi gerado para outro equipamento. Gere uma nova licença usando o ID desta máquina.",
    severity: "error",
  },
  NETWORK_ERROR: {
    title: "Falha de conexão",
    description:
      "Não foi possível falar com o serviço de licença local. Verifique se o sistema (Docker) está em execução.",
    severity: "warning",
  },
  INVALID_RESPONSE: {
    title: "Resposta incompleta",
    description: "O serviço de licença retornou dados inválidos. Atualize a página e tente novamente.",
    severity: "warning",
  },
  UNKNOWN: {
    title: "Ocorreu um problema",
    description: "Não foi possível concluir a ativação. Tente novamente ou contate o suporte.",
    severity: "error",
  },
};

function normalizeCode(raw: string | undefined | null): LicenseErrorCode {
  if (!raw || typeof raw !== "string") return "UNKNOWN";
  const upper = raw.toUpperCase().trim();
  if (upper in CODE_MAP) return upper as LicenseErrorCode;
  return "UNKNOWN";
}

/** Heuristic mapping from legacy Portuguese error strings (older servers without `code`). */
function inferCodeFromMessage(message: string): LicenseErrorCode {
  const m = message.toLowerCase();
  if (m.includes("gerada para outra") || (m.includes("outro equipamento") && m.includes("offline"))) {
    return "LICENSE_WRONG_MACHINE";
  }
  if (m.includes("não encontrada") || m.includes("nao encontrada")) return "LICENSE_NOT_FOUND";
  if (m.includes("expirada")) return "LICENSE_EXPIRED";
  if (m.includes("revogada")) return "LICENSE_REVOKED";
  if (m.includes("outro servidor")) return "LICENSE_BOUND_OTHER_HOST";
  if (m.includes("vinculada a outra máquina") || m.includes("vinculada a outra maquina")) {
    return "LICENSE_BOUND_OTHER_MACHINE";
  }
  if (m.includes("outra máquina") || m.includes("outra maquina")) return "LICENSE_BOUND_OTHER_MACHINE";
  if (m.includes("inacessível") || m.includes("inacessivel")) return "LICENSE_SERVER_UNAVAILABLE";
  if (m.includes("assinatura")) return "LICENSE_SIGNATURE_INVALID";
  return "UNKNOWN";
}

export function resolveLicenseUserMessage(
  code: string | undefined | null,
  serverError?: string | undefined | null,
): LicenseUserMessage {
  const normalized = normalizeCode(code);
  if (normalized !== "UNKNOWN") {
    const base = CODE_MAP[normalized];
    return {
      title: base.title,
      description: base.description,
      hint: base.hint,
      severity: base.severity,
    };
  }

  if (serverError && serverError.trim()) {
    const inferred = inferCodeFromMessage(serverError);
    if (inferred !== "UNKNOWN") {
      const base = CODE_MAP[inferred];
      return {
        title: base.title,
        description: base.description,
        hint: base.hint,
        severity: base.severity,
      };
    }
    return {
      title: "Não foi possível ativar",
      description: serverError.trim(),
      severity: "error",
    };
  }

  const fallback = CODE_MAP.UNKNOWN;
  return {
    title: fallback.title,
    description: fallback.description,
    severity: fallback.severity,
  };
}
