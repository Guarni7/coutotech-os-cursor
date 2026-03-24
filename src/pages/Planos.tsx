import { useState } from "react";
import { Crown, Check, Loader2, Copy, CheckCheck, QrCode, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/useSubscription";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import qrcodeBasico from "@/assets/qrcode-basico.jpeg";
import qrcodeProfissional from "@/assets/qrcode-profissional.jpeg";
import qrcodePremium from "@/assets/qrcode-premium.jpeg";

const planSubtitles: Record<string, string> = {
  basico: "Para técnicos autônomos",
  profissional: "Para assistências em crescimento",
  empresarial: "Para empresas e equipes maiores",
};

const planFeatures: Record<string, string[]> = {
  basico: [
    "1 usuário",
    "Até 50 clientes",
    "50 ordens/mês",
    "Agenda básica",
    "Exportação PDF",
    "Portal Público da OS",
    "Suporte por email",
  ],
  profissional: [
    "Até 5 usuários",
    "Até 1.000 clientes",
    "Ordens ilimitadas",
    "Controle de estoque",
    "Relatórios avançados",
    "Agenda completa",
    "Exportação PDF",
    "Portal Público da OS",
    "Suporte prioritário",
  ],
  empresarial: [
    "Usuários ilimitados",
    "Clientes ilimitados",
    "Ordens ilimitadas",
    "Relatórios completos",
    "Controle de estoque",
    "Agenda completa",
    "Exportação PDF",
    "Portal Público da OS",
    "Suporte dedicado",
  ],
};

const Planos = () => {
  const { planoSlug, isTrial } = useSubscription();
  const { empresaId } = useAuth();
  const [selectedPlano, setSelectedPlano] = useState<any>(null);
  const [pixDialogOpen, setPixDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: planos = [], isLoading } = useQuery({
    queryKey: ["planos-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("planos")
        .select("*")
        .eq("ativo", true)
        .order("preco", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const handleSelectPlan = (plano: any) => {
    setSelectedPlano(plano);
    setPixDialogOpen(true);
  };

  const handleCopyPix = () => {
    navigator.clipboard.writeText("52481899000126");
    setCopied(true);
    toast.success("Chave PIX copiada!");
    setTimeout(() => setCopied(false), 3000);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-fade-in">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto">
        <div className="flex justify-center mb-4">
          <div className="p-3 rounded-xl bg-primary/10">
            <Crown className="h-8 w-8 text-primary" />
          </div>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {isTrial ? "Escolha seu plano" : "Gerencie seu plano"}
        </h1>
        <p className="text-sm text-muted-foreground mt-2">
          {isTrial
            ? "Seu período de teste está ativo. Escolha um plano para continuar usando após o trial."
            : "Veja os planos disponíveis e faça upgrade quando quiser."}
        </p>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto items-stretch">
        {planos.map((plano: any) => {
          const isCurrentPlan = plano.slug === planoSlug;
          const isPro = plano.slug === "profissional";
          const features = planFeatures[plano.slug] || [];
          const subtitle = planSubtitles[plano.slug] || "";

          return (
            <Card
              key={plano.id}
              className={`relative overflow-hidden transition-all duration-300 flex flex-col ${
                isPro
                  ? "border-primary border-2 shadow-lg shadow-primary/10 md:scale-105 md:-my-3 z-10"
                  : "border-border hover:shadow-md"
              } ${isCurrentPlan ? "ring-2 ring-primary/50" : ""}`}
            >
              {isPro && (
                <div className="bg-primary text-primary-foreground text-xs font-bold px-4 py-1.5 text-center flex items-center justify-center gap-1.5">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  MAIS ESCOLHIDO
                </div>
              )}
              {isCurrentPlan && (
                <div className="absolute top-0 left-0 bg-success text-success-foreground text-[10px] font-bold px-3 py-1 rounded-br-lg">
                  ATUAL
                </div>
              )}
              <CardHeader className={`text-center pb-2 ${isPro ? "pt-4" : "pt-6"}`}>
                <CardTitle className="text-lg">{plano.nome}</CardTitle>
                {subtitle && (
                  <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
                )}
                <CardDescription className="pt-3">
                  <span className="text-3xl font-bold font-mono text-foreground">
                    R$ {Number(plano.preco).toFixed(0)}
                  </span>
                  <span className="text-muted-foreground">/mês</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 flex-1 flex flex-col">
                <ul className="space-y-2.5 flex-1">
                  {features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-success flex-shrink-0" />
                      <span className="text-muted-foreground">{feat}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full gap-1.5 mt-auto"
                  variant={isPro ? "default" : "outline"}
                  size={isPro ? "lg" : "default"}
                  disabled={isCurrentPlan && !isTrial}
                  onClick={() => handleSelectPlan(plano)}
                >
                  {isCurrentPlan && !isTrial ? (
                    "Plano atual"
                  ) : (
                    <>
                      <QrCode className="h-4 w-4" />
                      Escolher plano
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* PIX Payment Dialog */}
      <Dialog open={pixDialogOpen} onOpenChange={setPixDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-primary" />
              Pagamento via PIX
            </DialogTitle>
            <DialogDescription>
              Realize o pagamento do plano <strong>{selectedPlano?.nome}</strong> via PIX
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            <div className="text-center bg-secondary/50 rounded-lg p-4">
              <p className="text-sm text-muted-foreground mb-1">Valor mensal</p>
              <p className="text-3xl font-bold font-mono text-foreground">
                R$ {selectedPlano ? Number(selectedPlano.preco).toFixed(2) : "0,00"}
              </p>
            </div>

            {selectedPlano?.slug === "basico" && (
              <div className="flex justify-center">
                <img src={qrcodeBasico} alt="QR Code PIX - Plano Básico" className="w-48 h-48 rounded-lg border" />
              </div>
            )}
            {selectedPlano?.slug === "profissional" && (
              <div className="flex justify-center">
                <img src={qrcodeProfissional} alt="QR Code PIX - Plano Profissional" className="w-48 h-48 rounded-lg border" />
              </div>
            )}
            {selectedPlano?.slug === "empresarial" && (
              <div className="flex justify-center">
                <img src={qrcodePremium} alt="QR Code PIX - Plano Empresarial" className="w-48 h-48 rounded-lg border" />
              </div>
            )}

            <div className="space-y-2">
              <p className="text-sm font-medium">Beneficiário:</p>
              <p className="text-sm text-muted-foreground font-semibold">52.481.599 Sergio Guarnieri Couto</p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Chave PIX (CNPJ):</p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-muted rounded-md px-3 py-2 text-sm font-mono select-all">
                  52481899000126
                </code>
                <Button variant="outline" size="sm" onClick={handleCopyPix} className="gap-1.5">
                  {copied ? <CheckCheck className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copiado" : "Copiar"}
                </Button>
              </div>
            </div>

            <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 space-y-2">
              <p className="text-sm font-semibold text-foreground">Instruções:</p>
              <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                <li>Escaneie o QR Code ou copie a chave PIX acima</li>
                <li>Abra o app do seu banco e faça o PIX no valor indicado</li>
                <li>Envie o comprovante para nosso WhatsApp ou email</li>
                <li>Seu plano será ativado em até 24h úteis</li>
              </ol>
            </div>

            <p className="text-xs text-muted-foreground text-center">
              Após a confirmação do pagamento, seu plano será atualizado automaticamente pelo administrador.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Planos;
