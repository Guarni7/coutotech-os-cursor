import { useState, useEffect, useCallback } from "react";

const LICENSE_STORAGE_KEY = "coutotech_license_v2";
const LICENSE_CHECK_INTERVAL = 4 * 60 * 60 * 1000; // 4 hours

// ── Types ─────────────────────────────────────────────────────
export interface LicenseData {
  valid: boolean;
  chave?: string;
  cliente_nome?: string;
  validade?: string;
  tipo_licenca?: string;
  max_usuarios?: number;
  plano?: string;
  manutencao_valida_ate?: string | null;
  machine_id?: string;
  activation_mode?: "online" | "offline";
  error?: string;
  /** Stable code from license-service / Supabase (preferred for UX mapping). */
  errorCode?: string;
}

interface LicenseCache extends LicenseData {
  lastCheck: number;
}

// ── Dev Mode Detection ────────────────────────────────────────
/**
 * When true, LicenseGuard skips activation (see LicenseGuard).
 * - VITE_DEV_MODE=true: explicit opt-in (e.g. local testing without Docker license-service).
 * - import.meta.env.DEV: only while running `vite` dev server — not when serving a production build on localhost (Docker :8080).
 * Do NOT use hostname here: production self-hosted on http://localhost:8080 must still enforce license.
 */
export function isDevMode(): boolean {
  if (import.meta.env.VITE_DEV_MODE === "true") return true;
  if (import.meta.env.DEV) return true;
  return false;
}

// ── Detect Self-Hosted ────────────────────────────────────────
export function isSelfHosted(): boolean {
  const host = window.location.hostname;
  return !host.includes("lovable.app") && !host.includes("lovableproject.com");
}

// ── License Service URL ───────────────────────────────────────
function getLicenseServiceUrl(): string {
  // In self-hosted Docker, nginx proxies /api/license/ to the license-service
  return "/api/license";
}

// ── Hook ──────────────────────────────────────────────────────
export function useLicense() {
  const [licenseData, setLicenseData] = useState<LicenseData | null>(null);
  const [machineId, setMachineId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [serviceAvailable, setServiceAvailable] = useState(true);

  const selfHosted = isSelfHosted();
  const baseUrl = getLicenseServiceUrl();

  // ── Fetch machine ID and status on mount ──────────────────
  useEffect(() => {
    if (!selfHosted || isDevMode()) {
      setLoading(false);
      return;
    }

    const init = async () => {
      try {
        // Try to get status from license-service (Docker backend)
        const statusRes = await fetch(`${baseUrl}/status`, { signal: AbortSignal.timeout(5000) });
        const status = await statusRes.json();

        setMachineId(status.machine_id || "");
        setServiceAvailable(true);

        if (status.activated && status.valid) {
          const data: LicenseData = {
            valid: true,
            chave: status.chave,
            cliente_nome: status.cliente_nome,
            validade: status.validade,
            tipo_licenca: status.tipo_licenca,
            max_usuarios: status.max_usuarios,
            plano: status.plano,
            manutencao_valida_ate: status.manutencao_valida_ate,
            machine_id: status.machine_id,
          };
          setLicenseData(data);
          // Cache in localStorage
          localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify({ ...data, lastCheck: Date.now() }));
        } else {
          // Check localStorage cache
          const cached = loadCache();
          if (cached && cached.valid) {
            setLicenseData(cached);
          }
        }
      } catch {
        // License service not reachable - fallback to localStorage
        setServiceAvailable(false);
        console.warn("[License] License service not available, using cache");
        const cached = loadCache();
        if (cached && cached.valid) {
          setLicenseData(cached);
          // Try to extract machine ID from cache
          setMachineId(cached.machine_id || "");
        }
      }
      setLoading(false);
    };

    init();
  }, [selfHosted, baseUrl]);

  // ── Cache helpers ─────────────────────────────────────────
  function loadCache(): LicenseCache | null {
    try {
      const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  // ── Activate Online ───────────────────────────────────────
  const activateOnline = useCallback(async (chave: string): Promise<LicenseData> => {
    setValidating(true);
    try {
      const res = await fetch(`${baseUrl}/activate-online`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chave }),
      });

      let result: Record<string, unknown>;
      try {
        const text = await res.text();
        result = text ? (JSON.parse(text) as Record<string, unknown>) : {};
      } catch {
        const data: LicenseData = {
          valid: false,
          errorCode: "INVALID_RESPONSE",
          error: "Resposta inválida do serviço de licença.",
        };
        setLicenseData(data);
        return data;
      }

      if (!res.ok) {
        const data: LicenseData = {
          valid: false,
          errorCode: typeof result.code === "string" ? result.code : "LICENSE_SERVER_ERROR",
          error:
            typeof result.error === "string"
              ? result.error
              : "O serviço de licença retornou um erro. Tente novamente.",
          machine_id: typeof result.machine_id === "string" ? result.machine_id : undefined,
        };
        setLicenseData(data);
        return data;
      }

      const data: LicenseData = {
        valid: result.valid === true,
        chave: result.valid === true ? chave : undefined,
        cliente_nome: result.cliente_nome as string | undefined,
        validade: result.validade as string | undefined,
        tipo_licenca: result.tipo_licenca as string | undefined,
        max_usuarios: result.max_usuarios as number | undefined,
        plano: result.plano as string | undefined,
        manutencao_valida_ate: result.manutencao_valida_ate as string | null | undefined,
        machine_id: result.machine_id as string | undefined,
        activation_mode: "online",
        error: result.error as string | undefined,
        errorCode: typeof result.code === "string" ? result.code : undefined,
      };

      if (data.valid) {
        localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify({ ...data, lastCheck: Date.now() }));
      }

      setLicenseData(data);
      return data;
    } catch {
      const data: LicenseData = {
        valid: false,
        errorCode: "NETWORK_ERROR",
        error: "Não foi possível contatar o serviço de licença local. Verifique se o Docker está em execução.",
      };
      setLicenseData(data);
      return data;
    } finally {
      setValidating(false);
    }
  }, [baseUrl]);

  // ── Activate Offline ──────────────────────────────────────
  const activateOffline = useCallback(async (licenseBase64: string): Promise<LicenseData> => {
    setValidating(true);
    try {
      const res = await fetch(`${baseUrl}/activate-offline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ license_data: licenseBase64 }),
      });

      let result: Record<string, unknown>;
      try {
        const text = await res.text();
        result = text ? (JSON.parse(text) as Record<string, unknown>) : {};
      } catch {
        const data: LicenseData = {
          valid: false,
          errorCode: "INVALID_RESPONSE",
          error: "Resposta inválida do serviço de licença.",
        };
        setLicenseData(data);
        return data;
      }

      if (!res.ok) {
        const data: LicenseData = {
          valid: false,
          errorCode: typeof result.code === "string" ? result.code : "LICENSE_SERVER_ERROR",
          error:
            typeof result.error === "string"
              ? result.error
              : "Não foi possível processar a licença offline.",
        };
        setLicenseData(data);
        return data;
      }

      const data: LicenseData = {
        valid: result.valid === true,
        chave: result.chave as string | undefined,
        cliente_nome: result.cliente_nome as string | undefined,
        validade: result.validade as string | undefined,
        tipo_licenca: result.tipo_licenca as string | undefined,
        max_usuarios: result.max_usuarios as number | undefined,
        plano: result.plano as string | undefined,
        manutencao_valida_ate: result.manutencao_valida_ate as string | null | undefined,
        machine_id: result.machine_id as string | undefined,
        activation_mode: "offline",
        error: result.error as string | undefined,
        errorCode: typeof result.code === "string" ? result.code : undefined,
      };

      if (data.valid) {
        localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify({ ...data, lastCheck: Date.now() }));
      }

      setLicenseData(data);
      return data;
    } catch {
      const data: LicenseData = {
        valid: false,
        errorCode: "NETWORK_ERROR",
        error: "Falha na comunicação com o serviço de licença local.",
      };
      setLicenseData(data);
      return data;
    } finally {
      setValidating(false);
    }
  }, [baseUrl]);

  // ── Clear License ─────────────────────────────────────────
  const clearLicense = useCallback(async () => {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
    // Also remove old v1 key
    localStorage.removeItem("coutotech_license");
    setLicenseData(null);
    try {
      await fetch(`${baseUrl}/deactivate`, { method: "POST" });
    } catch {
      // Ignore
    }
  }, [baseUrl]);

  // ── Derived state ─────────────────────────────────────────
  const isLicenseValid = !selfHosted || (licenseData?.valid === true);

  const isVitalicia = licenseData?.tipo_licenca === "vitalicia";

  const manutencaoVencida = licenseData?.manutencao_valida_ate
    ? new Date(licenseData.manutencao_valida_ate) < new Date()
    : false;

  const manutencaoVencendoEm30Dias = licenseData?.manutencao_valida_ate
    ? (() => {
        const dt = new Date(licenseData.manutencao_valida_ate);
        const diffDays = (dt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
        return diffDays > 0 && diffDays <= 30;
      })()
    : false;

  return {
    selfHosted,
    licenseData,
    machineId,
    loading,
    validating,
    serviceAvailable,
    isLicenseValid,
    isVitalicia,
    manutencaoVencida,
    manutencaoVencendoEm30Dias,
    activateOnline,
    activateOffline,
    clearLicense,
  };
}
