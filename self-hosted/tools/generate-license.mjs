#!/usr/bin/env node
/**
 * Coutotech License Generator (CLI)
 * ──────────────────────────────────
 * Generates a signed license file for offline activation.
 *
 * Usage:
 *   node generate-license.mjs \
 *     --key ./keys/private-key.pem \
 *     --chave CTOS-XXXX-XXXX-XXXX \
 *     --cliente "Nome do Cliente" \
 *     --tipo vitalicia \
 *     --machine HWID-XXXX-XXXX-XXXX-XXXX \
 *     --usuarios 5 \
 *     --plano pro \
 *     [--validade 365] \
 *     [--manutencao 365] \
 *     [--output ./license-cliente.dat]
 *
 * License Types:
 *   teste        → 7 days
 *   mensal       → 30 days
 *   trimestral   → 90 days
 *   semestral    → 180 days
 *   anual        → 365 days
 *   vitalicia    → No expiry
 *   personalizada → Custom days via --validade
 */

import { readFileSync, writeFileSync } from "node:fs";
import { createSign } from "node:crypto";
import { resolve } from "node:path";

// ── Parse Args ────────────────────────────────────────────────
function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const key = argv[i].slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : true;
      args[key] = val;
      if (val !== true) i++;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));

// ── Validation ────────────────────────────────────────────────
const REQUIRED = ["key", "chave", "cliente", "tipo", "machine"];
const missing = REQUIRED.filter((k) => !args[k]);

if (missing.length > 0 || args.help) {
  console.log(`
  ╔══════════════════════════════════════════════════╗
  ║  Coutotech License Generator                     ║
  ╚══════════════════════════════════════════════════╝

  Uso:
    node generate-license.mjs \\
      --key ./keys/private-key.pem \\
      --chave CTOS-ABCD-1234-5678 \\
      --cliente "Nome do Cliente" \\
      --tipo vitalicia \\
      --machine HWID-XXXX-XXXX-XXXX-XXXX \\
      --usuarios 5 \\
      --plano pro

  Tipos: teste, mensal, trimestral, semestral, anual, vitalicia, personalizada

  Opções:
    --key        Caminho para private-key.pem (obrigatório)
    --chave      Chave da licença CTOS-XXXX (obrigatório)
    --cliente    Nome do cliente (obrigatório)
    --tipo       Tipo da licença (obrigatório)
    --machine    ID da máquina do cliente (obrigatório)
    --usuarios   Máximo de usuários (padrão: 5)
    --plano      basico, pro, enterprise (padrão: basico)
    --validade   Dias de validade (apenas para 'personalizada')
    --manutencao Dias de manutenção/suporte
    --email      Email do cliente
    --output     Caminho do arquivo de saída
  `);
  if (missing.length > 0) {
    console.log(`  ✗ Parâmetros faltando: ${missing.join(", ")}\n`);
  }
  process.exit(1);
}

// ── Duration Map ──────────────────────────────────────────────
const DURATION_DAYS = {
  teste: 7,
  mensal: 30,
  trimestral: 90,
  semestral: 180,
  anual: 365,
  vitalicia: null,
  personalizada: null,
};

const tipo = args.tipo.toLowerCase();
if (!(tipo in DURATION_DAYS)) {
  console.error(`  ✗ Tipo inválido: ${tipo}. Use: ${Object.keys(DURATION_DAYS).join(", ")}`);
  process.exit(1);
}

// ── Build License Payload ─────────────────────────────────────
let validade = null;
if (tipo === "vitalicia") {
  validade = "9999-12-31T23:59:59.000Z";
} else if (tipo === "personalizada") {
  const days = parseInt(args.validade);
  if (!days || days <= 0) {
    console.error("  ✗ Para tipo 'personalizada', informe --validade com número de dias");
    process.exit(1);
  }
  validade = new Date(Date.now() + days * 86400000).toISOString();
} else {
  const days = DURATION_DAYS[tipo];
  validade = new Date(Date.now() + days * 86400000).toISOString();
}

let manutencaoAte = null;
if (args.manutencao) {
  const mDays = parseInt(args.manutencao);
  if (mDays > 0) {
    manutencaoAte = new Date(Date.now() + mDays * 86400000).toISOString();
  }
}

const payload = {
  version: 2,
  chave: args.chave,
  cliente_nome: args.cliente,
  cliente_email: args.email || null,
  tipo_licenca: tipo,
  validade,
  max_usuarios: parseInt(args.usuarios) || 5,
  plano: args.plano || "basico",
  machine_id: args.machine,
  manutencao_valida_ate: manutencaoAte,
  emitida_em: new Date().toISOString(),
  revogada: false,
};

// ── Sign ──────────────────────────────────────────────────────
const privateKeyPath = resolve(args.key);
const privateKey = readFileSync(privateKeyPath, "utf8");

// Canonical JSON (sorted keys)
const canonical = JSON.stringify(payload, Object.keys(payload).sort());

const sign = createSign("SHA256");
sign.update(canonical);
sign.end();
const signature = sign.sign(privateKey, "base64");

const signedLicense = { ...payload, signature };

// ── Output ────────────────────────────────────────────────────
const outputFile = args.output || `./license-${args.chave.replace(/[^A-Za-z0-9]/g, "")}.dat`;
const outputPath = resolve(outputFile);

// Save as base64 (single-line, easy to paste)
const base64Data = Buffer.from(JSON.stringify(signedLicense)).toString("base64");
writeFileSync(outputPath, base64Data, "utf8");

// Also save readable JSON version
const jsonPath = outputPath.replace(/\.dat$/, ".json");
writeFileSync(jsonPath, JSON.stringify(signedLicense, null, 2), "utf8");

console.log(`
  ╔══════════════════════════════════════════════════╗
  ║  Licença gerada com sucesso!                     ║
  ╚══════════════════════════════════════════════════╝

  Cliente:    ${payload.cliente_nome}
  Chave:      ${payload.chave}
  Tipo:       ${payload.tipo_licenca}
  Validade:   ${payload.validade}
  Máquina:    ${payload.machine_id}
  Plano:      ${payload.plano}
  Usuários:   ${payload.max_usuarios}
  Manutenção: ${payload.manutencao_valida_ate || "N/A"}

  Arquivos:
    • ${outputPath} (base64 - para ativação offline)
    • ${jsonPath} (JSON - para referência)

  Instrução para o cliente:
    1. Copie o conteúdo do arquivo .dat
    2. Cole no campo "Licença Offline" na tela de ativação
    3. Clique em "Ativar Offline"
`);
