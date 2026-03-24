import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Zap, ArrowLeft, CheckCircle, Check, Crown, Rocket, Star, Loader2 } from "lucide-react";

interface PlanoOption {
  slug: string;
  nome: string;
  preco: number;
  recursos: string[];
  icon: React.ReactNode;
  popular?: boolean;
}

const planosDisponiveis: PlanoOption[] = [
  {
    slug: "basico",
    nome: "Básico",
    preco: 49,
    icon: <Rocket className="h-6 w-6" />,
    recursos: ["1 usuário", "Até 50 clientes", "Até 50 ordens/mês"],
  },
  {
    slug: "profissional",
    nome: "Profissional",
    preco: 89,
    icon: <Star className="h-6 w-6" />,
    popular: true,
    recursos: ["Até 5 usuários", "Até 1.000 clientes", "Ordens ilimitadas"],
  },
  {
    slug: "empresarial",
    nome: "Empresarial",
    preco: 149,
    icon: <Crown className="h-6 w-6" />,
    recursos: ["Usuários ilimitados", "Clientes ilimitados", "Ordens ilimitadas"],
  },
];

interface PlanoStepProps {
  loading: boolean;
  selectedPlano: string | null;
  onBack: () => void;
  onSelectPlano: (slug: string) => void;
}

export default function PlanoStep({ loading, selectedPlano, onBack, onSelectPlano }: PlanoStepProps) {
  return (
    <div className="w-full max-w-4xl">
      <div className="text-center mb-8">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao segmento
        </button>
        <div className="flex justify-center mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-primary glow-primary">
            <Zap className="h-6 w-6 text-primary-foreground" />
          </div>
        </div>
        <h1 className="text-2xl font-bold gradient-text-primary font-mono">Coutotech-OS</h1>
        <p className="text-muted-foreground mt-2">Escolha seu plano – Etapa 3 de 3</p>
        <Badge variant="outline" className="mt-3 text-success border-success/30 bg-success/5">
          <CheckCircle className="h-3 w-3 mr-1" />
          14 dias de teste grátis em todos os planos
        </Badge>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {planosDisponiveis.map((plano) => (
          <Card
            key={plano.slug}
            className={`relative transition-all duration-300 hover:shadow-lg hover:-translate-y-1 cursor-pointer ${
              plano.popular ? "border-primary shadow-md ring-1 ring-primary/20" : "border-border"
            } ${selectedPlano === plano.slug && loading ? "opacity-70 pointer-events-none" : ""}`}
          >
            {plano.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                <Badge className="gradient-primary text-primary-foreground shadow-sm">
                  Mais popular
                </Badge>
              </div>
            )}
            <CardHeader className="text-center pb-2 pt-6">
              <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-xl mb-3 ${
                plano.popular ? "gradient-primary text-primary-foreground glow-primary" : "bg-muted text-muted-foreground"
              }`}>
                {plano.icon}
              </div>
              <CardTitle className="text-lg">{plano.nome}</CardTitle>
              <div className="mt-2">
                <span className="text-3xl font-bold text-foreground">R${plano.preco}</span>
                <span className="text-muted-foreground text-sm">/mês</span>
              </div>
            </CardHeader>
            <CardContent className="pt-2">
              <ul className="space-y-2.5">
                {plano.recursos.map((recurso, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-success flex-shrink-0" />
                    <span>{recurso}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button
                className="w-full"
                variant={plano.popular ? "default" : "outline"}
                disabled={loading}
                onClick={() => onSelectPlano(plano.slug)}
              >
                {loading && selectedPlano === plano.slug ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                {loading && selectedPlano === plano.slug ? "Criando conta..." : "Começar teste grátis"}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      <p className="text-center text-xs text-muted-foreground mt-6">
        Sem compromisso. Cancele a qualquer momento durante o período de teste.
      </p>
    </div>
  );
}
