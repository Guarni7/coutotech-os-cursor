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
}

interface LicenseCache extends LicenseData {
  lastCheck: number;
}

// ── Dev Mode Detection ────────────────────────────────────────
export function isDevMode(): boolean {
  // Check VITE env var
  if (import.meta.env.VITE_DEV_MODE === "true") return true;
  // Auto-detect localhost
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") return true;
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
      const result = await res.json();

      const data: LicenseData = {
        valid: result.valid === true,
        chave: result.valid ? chave : undefined,
        cliente_nome: result.cliente_nome,
        validade: result.validade,
        tipo_licenca: result.tipo_licenca,
        max_usuarios: result.max_usuarios,
        plano: result.plano,
        manutencao_valida_ate: result.manutencao_valida_ate,
        machine_id: result.machine_id,
        activation_mode: "online",
        error: result.error,
      };

      if (data.valid) {
        localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify({ ...data, lastCheck: Date.now() }));
      }

      setLicenseData(data);
      return data;
    } catch (err) {
      const data: LicenseData = {
        valid: false,
        error: "Falha na comunicação com o serviço de licença. Verifique se o sistema está rodando corretamente.",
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
      const result = await res.json();

      const data: LicenseData = {
        valid: result.valid === true,
        chave: result.chave,
        cliente_nome: result.cliente_nome,
        validade: result.validade,
        tipo_licenca: result.tipo_licenca,
        max_usuarios: result.max_usuarios,
        plano: result.plano,
        manutencao_valida_ate: result.manutencao_valida_ate,
        machine_id: result.machine_id,
        activation_mode: "offline",
        error: result.error,
      };

      if (data.valid) {
        localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify({ ...data, lastCheck: Date.now() }));
      }

      setLicenseData(data);
      return data;
    } catch {
      const data: LicenseData = {
        valid: false,
        error: "Falha na comunicação com o serviço de licença local.",
      };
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
