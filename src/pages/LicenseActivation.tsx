import { useState } from "react";
import { KeyRound, Loader2, ShieldAlert, CheckCircle2, Wifi, WifiOff, Copy, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useLicense } from "@/hooks/useLicense";
import { toast } from "sonner";

const LicenseActivation = () => {
  const [chave, setChave] = useState("");
  const [offlineLicense, setOfflineLicense] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const { machineId, activateOnline, activateOffline, validating, serviceAvailable } = useLicense();

  const formatKey = (value: string) => {
    const clean = value.toUpperCase().replace(/[^A-Z0-9]/g, "");
    const parts: string[] = [];
    let raw = clean;
    if (raw.startsWith("CTOS")) {
      parts.push("CTOS");
      raw = raw.slice(4);
    }
    for (let i = 0; i < raw.length && parts.length < 4; i += 4) {
      parts.push(raw.slice(i, i + 4));
    }
    return parts.join("-");
  };

  const copyMachineId = () => {
    navigator.clipboard.writeText(machineId);
    toast.success("ID da máquina copiado!");
  };

  const handleOnlineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!chave.trim()) {
      setError("Informe a chave de licença");
      return;
    }

    const result = await activateOnline(chave.trim());
    if (result.valid) {
      setSuccess(`Licença ativada para ${result.cliente_nome || "cliente"}!`);
      setTimeout(() => window.location.reload(), 1500);
    } else {
      setError(result.error || "Chave inválida, expirada ou já vinculada a outra máquina.");
    }
  };

  const handleOfflineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!offlineLicense.trim()) {
      setError("Cole os dados da licença offline");
      return;
    }

    const result = await activateOffline(offlineLicense.trim());
    if (result.valid) {
      setSuccess(`Licença ativada para ${result.cliente_nome || "cliente"}!`);
      setTimeout(() => window.location.reload(), 1500);
    } else {
      setError(result.error || "Licença offline inválida.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/30 p-4">
      <Card className="w-full max-w-lg shadow-xl border-border/50">
        <CardHeader className="text-center space-y-3">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <KeyRound className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold">Ativação de Licença</CardTitle>
          <CardDescription>
            Ative o Coutotech-OS nesta máquina usando uma chave online ou licença offline.
          </CardDescription>

          {/* Machine ID Display */}
          {machineId && (
            <div className="mt-3 p-3 rounded-lg bg-muted/50 border border-border">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Monitor className="h-3.5 w-3.5" />
                <span>ID desta máquina</span>
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-sm font-mono font-semibold tracking-wider text-foreground">
                  {machineId}
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={copyMachineId}
                  className="h-7 px-2"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardHeader>

        <CardContent>
          <Tabs defaultValue={serviceAvailable ? "online" : "offline"} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="online" className="flex items-center gap-1.5">
                <Wifi className="h-3.5 w-3.5" />
                Online
              </TabsTrigger>
              <TabsTrigger value="offline" className="flex items-center gap-1.5">
                <WifiOff className="h-3.5 w-3.5" />
                Offline
              </TabsTrigger>
            </TabsList>

            {/* ── Online Tab ── */}
            <TabsContent value="online">
              <form onSubmit={handleOnlineSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Chave de Licença</label>
                  <Input
                    placeholder="CTOS-XXXX-XXXX-XXXX"
                    value={chave}
                    onChange={(e) => setChave(formatKey(e.target.value))}
                    maxLength={19}
                    className="text-center font-mono text-lg tracking-wider h-12"
                    disabled={validating}
                  />
                  <p className="text-xs text-muted-foreground">
                    Informe a chave fornecida. O sistema validará com o servidor e salvará a ativação localmente.
                  </p>
                </div>

                {!serviceAvailable && (
                  <div className="flex items-center gap-2 text-sm text-yellow-600 dark:text-yellow-500 bg-yellow-50 dark:bg-yellow-950/30 p-3 rounded-lg">
                    <WifiOff className="h-4 w-4 flex-shrink-0" />
                    <span>Servidor inacessível. Use a aba Offline para ativar sem internet.</span>
                  </div>
                )}

                <Button type="submit" className="w-full h-11" disabled={validating}>
                  {validating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Validando...
                    </>
                  ) : (
                    <>
                      <Wifi className="h-4 w-4 mr-2" />
                      Ativar Online
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>

            {/* ── Offline Tab ── */}
            <TabsContent value="offline">
              <form onSubmit={handleOfflineSubmit} className="space-y-4">
                <div className="space-y-2">
                  <div className="p-3 rounded-lg bg-muted/30 border border-border text-sm space-y-2">
                    <p className="font-medium text-foreground">Como ativar offline:</p>
                    <ol className="list-decimal list-inside space-y-1 text-muted-foreground text-xs">
                      <li>Copie o <strong>ID da máquina</strong> acima</li>
                      <li>Envie o ID para o administrador do sistema</li>
                      <li>Receba o arquivo/código de licença offline</li>
                      <li>Cole o conteúdo abaixo e clique em Ativar</li>
                    </ol>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Licença Offline</label>
                  <Textarea
                    placeholder="Cole aqui o conteúdo do arquivo de licença (.dat) recebido do administrador..."
                    value={offlineLicense}
                    onChange={(e) => setOfflineLicense(e.target.value)}
                    rows={5}
                    className="font-mono text-xs resize-none"
                    disabled={validating}
                  />
                </div>

                <Button type="submit" className="w-full h-11" disabled={validating} variant="secondary">
                  {validating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Validando...
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-4 w-4 mr-2" />
                      Ativar Offline
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          {/* ── Error/Success Messages ── */}
          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 p-3 rounded-lg mt-4">
              <ShieldAlert className="h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 p-3 rounded-lg mt-4">
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <p className="text-[11px] text-muted-foreground text-center mt-6">
            Coutotech-OS • Licença vinculada ao servidor e hardware
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default LicenseActivation;
