/**
 * Coutotech License Service
 * ─────────────────────────
 * Microservice running inside the self-hosted Docker stack.
 * Responsibilities:
 *   - Generate a stable machine ID from OS/hardware info
 *   - Validate license signatures (Ed25519) locally
 *   - Persist license.json on a Docker volume
 *   - Proxy online activation to the cloud server
 *   - Serve license status to the frontend
 */

import { createServer } from "node:http";
import { readFile, writeFile, access } from "node:fs/promises";
import { createHash, createVerify } from "node:crypto";
import { hostname, networkInterfaces, cpus } from "node:os";
import { execSync } from "node:child_process";

const PORT = 3099;
const LICENSE_PATH = "/data/license.json";
const PUBLIC_KEY_PATH = "/app/public-key.pem";

let PUBLIC_KEY = null;

// ── Machine ID ────────────────────────────────────────────────
function generateMachineId() {
  const parts = [];

  // 1. Hostname
  parts.push(hostname());

  // 2. First non-internal MAC address
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (!net.internal && net.mac && net.mac !== "00:00:00:00:00:00") {
        parts.push(net.mac);
        break;
      }
    }
    if (parts.length > 1) break;
  }

  // 3. CPU model
  const cpuList = cpus();
  if (cpuList.length > 0) {
    parts.push(cpuList[0].model);
    parts.push(String(cpuList.length));
  }

  // 4. /etc/machine-id (Linux) or fallback
  try {
    const mid = execSync("cat /etc/machine-id 2>/dev/null || echo none", {
      encoding: "utf8",
      timeout: 2000,
    }).trim();
    if (mid !== "none") parts.push(mid);
  } catch {
    // Ignore
  }

  // 5. Total memory
  try {
    const totalMem = execSync(
      "cat /proc/meminfo 2>/dev/null | head -1 || echo none",
      { encoding: "utf8", timeout: 2000 }
    ).trim();
    if (totalMem !== "none") parts.push(totalMem);
  } catch {
    // Ignore
  }

  const raw = parts.join("|");
  const hash = createHash("sha256").update(raw).digest("hex");

  // Format: CTOS-XXXX-XXXX-XXXX-XXXX (readable)
  const short = hash.substring(0, 16).toUpperCase();
  return `HWID-${short.slice(0, 4)}-${short.slice(4, 8)}-${short.slice(8, 12)}-${short.slice(12, 16)}`;
}

const MACHINE_ID = generateMachineId();
console.log(`[License Service] Machine ID: ${MACHINE_ID}`);

// ── License File I/O ──────────────────────────────────────────
async function readLicense() {
  try {
    await access(LICENSE_PATH);
    const raw = await readFile(LICENSE_PATH, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeLicense(data) {
  await writeFile(LICENSE_PATH, JSON.stringify(data, null, 2), "utf8");
}

// ── Signature Verification ────────────────────────────────────
function verifyLicenseSignature(licenseData) {
  if (!PUBLIC_KEY) return { valid: false, error: "Chave pública não carregada" };

  try {
    const { signature, ...payload } = licenseData;
    if (!signature) return { valid: false, error: "Licença sem assinatura" };

    // Canonical JSON (sorted keys)
    const canonical = JSON.stringify(payload, Object.keys(payload).sort());

    const verify = createVerify("SHA256");
    verify.update(canonical);
    verify.end();

    const isValid = verify.verify(PUBLIC_KEY, signature, "base64");
    return { valid: isValid, error: isValid ? null : "Assinatura inválida" };
  } catch (err) {
    return { valid: false, error: `Erro de verificação: ${err.message}` };
  }
}

// ── License Validation Logic ──────────────────────────────────
function validateLicenseData(data) {
  if (!data) return { valid: false, error: "Sem dados de licença" };

  // 1. Verify signature
  const sigCheck = verifyLicenseSignature(data);
  if (!sigCheck.valid) return sigCheck;

  // 2. Check machine binding
  if (data.machine_id && data.machine_id !== MACHINE_ID) {
    return { valid: false, error: "Licença vinculada a outra máquina" };
  }

  // 3. Check revocation flag
  if (data.revogada) {
    return { valid: false, error: "Licença revogada" };
  }

  // 4. Check expiration (skip for vitalicia)
  if (data.tipo_licenca !== "vitalicia" && data.validade) {
    const expiry = new Date(data.validade);
    if (expiry < new Date()) {
      return { valid: false, error: "Licença expirada" };
    }
  }

  return {
    valid: true,
    chave: data.chave,
    cliente_nome: data.cliente_nome,
    validade: data.validade,
    tipo_licenca: data.tipo_licenca,
    max_usuarios: data.max_usuarios,
    plano: data.plano,
    manutencao_valida_ate: data.manutencao_valida_ate,
  };
}

// ── HTTP Handlers ─────────────────────────────────────────────
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(res, status, data) {
  res.writeHead(status, { ...CORS, "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

async function handleMachineId(req, res) {
  json(res, 200, { machine_id: MACHINE_ID });
}

async function handleStatus(req, res) {
  const license = await readLicense();
  if (!license) {
    return json(res, 200, { activated: false, machine_id: MACHINE_ID });
  }

  const result = validateLicenseData(license);
  return json(res, 200, {
    activated: result.valid,
    machine_id: MACHINE_ID,
    ...result,
  });
}

async function handleActivateOnline(req, res, body) {
  const { chave } = body;
  if (!chave) {
    return json(res, 400, {
      valid: false,
      code: "LICENSE_NOT_FOUND",
      error: "Chave não informada",
    });
  }

  const cloudUrl =
    process.env.LICENSE_SERVER_URL ||
    process.env.VITE_LICENSE_SERVER_URL ||
    "https://fvgychreahregvhzhnmr.supabase.co/functions/v1/validar-licenca";

  try {
    const cloudRes = await fetch(cloudUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chave, hostname: hostname(), machine_id: MACHINE_ID }),
    });

    let cloudData;
    try {
      const text = await cloudRes.text();
      cloudData = text ? JSON.parse(text) : {};
    } catch {
      return json(res, 200, {
        valid: false,
        code: "INVALID_SERVER_RESPONSE",
        error: "Resposta inválida do servidor de licenças.",
        machine_id: MACHINE_ID,
      });
    }

    if (!cloudRes.ok) {
      const code = cloudData.code || "LICENSE_SERVER_ERROR";
      const msg =
        cloudData.error ||
        (cloudRes.status >= 500
          ? "Servidor de licenças temporariamente indisponível."
          : "Não foi possível validar a chave no servidor.");
      return json(res, 200, {
        valid: false,
        code,
        error: msg,
        machine_id: MACHINE_ID,
      });
    }

    if (cloudData.valid) {
      const licenseFile = {
        version: 2,
        chave,
        cliente_nome: cloudData.cliente_nome,
        tipo_licenca: cloudData.tipo_licenca,
        validade: cloudData.validade,
        max_usuarios: cloudData.max_usuarios,
        plano: cloudData.plano || "basico",
        manutencao_valida_ate: cloudData.manutencao_valida_ate,
        machine_id: MACHINE_ID,
        activated_at: new Date().toISOString(),
        activation_mode: "online",
      };
      await writeLicense(licenseFile);
      return json(res, 200, { valid: true, machine_id: MACHINE_ID, ...cloudData });
    }

    return json(res, 200, {
      valid: false,
      code: cloudData.code || "LICENSE_INVALID",
      error:
        cloudData.error ||
        "Não foi possível ativar esta chave. Verifique os dados ou contate o suporte.",
      machine_id: MACHINE_ID,
    });
  } catch (err) {
    console.error("[License Service] activate-online:", err);
    return json(res, 200, {
      valid: false,
      code: "LICENSE_SERVER_UNAVAILABLE",
      error:
        "Não foi possível conectar ao servidor de licenças. Verifique a internet ou use a ativação offline.",
      offline_required: true,
      machine_id: MACHINE_ID,
    });
  }
}

async function handleActivateOffline(req, res, body) {
  const { license_data } = body;
  if (!license_data) {
    return json(res, 400, {
      valid: false,
      code: "LICENSE_FORMAT_INVALID",
      error: "Dados da licença não informados",
    });
  }

  let parsed;
  try {
    if (typeof license_data === "string") {
      const decoded = Buffer.from(license_data, "base64").toString("utf8");
      parsed = JSON.parse(decoded);
    } else {
      parsed = license_data;
    }
  } catch {
    return json(res, 400, {
      valid: false,
      code: "LICENSE_FORMAT_INVALID",
      error: "Formato de licença inválido. Cole o conteúdo completo do arquivo.",
    });
  }

  const sigCheck = verifyLicenseSignature(parsed);
  if (!sigCheck.valid) {
    const code =
      sigCheck.error === "Chave pública não carregada"
        ? "LICENSE_SERVER_ERROR"
        : "LICENSE_SIGNATURE_INVALID";
    return json(res, 200, { valid: false, code, error: sigCheck.error });
  }

  if (parsed.machine_id && parsed.machine_id !== MACHINE_ID) {
    return json(res, 200, {
      valid: false,
      code: "LICENSE_WRONG_MACHINE",
      error: `Esta licença offline foi gerada para outro equipamento. O ID esperado não corresponde a esta máquina (${MACHINE_ID}).`,
    });
  }

  if (parsed.tipo_licenca !== "vitalicia" && parsed.validade) {
    if (new Date(parsed.validade) < new Date()) {
      return json(res, 200, {
        valid: false,
        code: "LICENSE_EXPIRED",
        error: "Licença expirada",
      });
    }
  }

  // Save locally
  const licenseFile = {
    ...parsed,
    version: 2,
    activated_at: new Date().toISOString(),
    activation_mode: "offline",
  };
  await writeLicense(licenseFile);

  return json(res, 200, {
    valid: true,
    cliente_nome: parsed.cliente_nome,
    tipo_licenca: parsed.tipo_licenca,
    validade: parsed.validade,
    max_usuarios: parsed.max_usuarios,
    plano: parsed.plano,
    manutencao_valida_ate: parsed.manutencao_valida_ate,
    machine_id: MACHINE_ID,
  });
}

async function handleDeactivate(req, res) {
  try {
    await writeFile(LICENSE_PATH, "", "utf8");
  } catch {
    // Ignore
  }
  json(res, 200, { success: true });
}

// ── Server ────────────────────────────────────────────────────
function parseBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString()));
      } catch {
        resolve({});
      }
    });
    req.on("error", reject);
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;

  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS);
    return res.end();
  }

  try {
    if (path === "/health") {
      return json(res, 200, { status: "ok" });
    }
    if (path === "/api/license/machine-id" && req.method === "GET") {
      return await handleMachineId(req, res);
    }
    if (path === "/api/license/status" && req.method === "GET") {
      return await handleStatus(req, res);
    }
    if (path === "/api/license/activate-online" && req.method === "POST") {
      const body = await parseBody(req);
      return await handleActivateOnline(req, res, body);
    }
    if (path === "/api/license/activate-offline" && req.method === "POST") {
      const body = await parseBody(req);
      return await handleActivateOffline(req, res, body);
    }
    if (path === "/api/license/deactivate" && req.method === "POST") {
      return await handleDeactivate(req, res);
    }

    json(res, 404, { error: "Not found" });
  } catch (err) {
    console.error("[License Service] Error:", err);
    json(res, 500, {
      valid: false,
      code: "LICENSE_SERVER_ERROR",
      error: "Erro interno no serviço de licenças. Tente novamente.",
    });
  }
});

// ── Startup ───────────────────────────────────────────────────
async function start() {
  // Load public key
  try {
    PUBLIC_KEY = await readFile(PUBLIC_KEY_PATH, "utf8");
    console.log("[License Service] Public key loaded");
  } catch {
    console.warn("[License Service] WARNING: No public key found. Offline validation disabled.");
    console.warn("[License Service] Generate keys with: node tools/generate-keys.mjs");
  }

  // Check existing license
  const existing = await readLicense();
  if (existing) {
    const result = validateLicenseData(existing);
    console.log(`[License Service] Existing license: ${result.valid ? "VALID" : "INVALID"} - ${result.error || result.cliente_nome}`);
  } else {
    console.log("[License Service] No license file found. Awaiting activation.");
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[License Service] Running on port ${PORT}`);
  });
}

start();
