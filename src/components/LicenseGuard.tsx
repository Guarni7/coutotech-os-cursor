import { useLicense, isDevMode } from "@/hooks/useLicense";
import LicenseActivation from "@/pages/LicenseActivation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export function LicenseGuard({ children }: { children: React.ReactNode }) {
  const { selfHosted, isLicenseValid, loading } = useLicense();
  const devMode = isDevMode();
  const { isSuperAdmin } = useAuth();

  // Not self-hosted (cloud version) — skip license check
  if (!selfHosted) return <>{children}</>;

  // DEV MODE — skip license check (admin-only banner)
  if (devMode) {
    return (
      <>
        {isSuperAdmin && (
          <div className="fixed bottom-3 left-3 z-[9999] px-3 py-1.5 rounded-md bg-yellow-500/90 text-yellow-950 text-xs font-semibold shadow-lg pointer-events-none select-none">
            ⚠ Modo desenvolvimento ativo
          </div>
        )}
        {children}
      </>
    );
  }

  // Loading license data
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // License invalid — show activation screen
  if (!isLicenseValid) {
    return <LicenseActivation />;
  }

  return <>{children}</>;
}
