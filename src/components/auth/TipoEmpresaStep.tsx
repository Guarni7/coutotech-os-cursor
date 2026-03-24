import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Zap, ArrowLeft, Wrench, ShoppingBag, Briefcase, GraduationCap, Calculator, LayoutGrid, Check } from "lucide-react";
import { TIPOS_EMPRESA, type TipoEmpresa } from "@/hooks/useEmpresa";

const ICON_MAP: Record<TipoEmpresa, React.ReactNode> = {
  assistencia_tecnica: <Wrench className="h-6 w-6" />,
  comercio_varejo: <ShoppingBag className="h-6 w-6" />,
  servicos: <Briefcase className="h-6 w-6" />,
  educacao: <GraduationCap className="h-6 w-6" />,
  contabilidade: <Calculator className="h-6 w-6" />,
  outro: <LayoutGrid className="h-6 w-6" />,
};

interface TipoEmpresaStepProps {
  tipoEmpresa: TipoEmpresa;
  onSelect: (tipo: TipoEmpresa) => void;
  onBack: () => void;
  onContinue: () => void;
}

export default function TipoEmpresaStep({ tipoEmpresa, onSelect, onBack, onContinue }: TipoEmpresaStepProps) {
  return (
    <div className="w-full max-w-3xl">
      <div className="text-center mb-8">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar aos dados
        </button>
        <div className="flex justify-center mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl gradient-primary glow-primary">
            <Zap className="h-6 w-6 text-primary-foreground" />
          </div>
        </div>
        <h1 className="text-2xl font-bold gradient-text-primary font-mono">Coutotech-OS</h1>
        <p className="text-muted-foreground mt-2">Qual é o segmento da sua empresa? – Etapa 2 de 3</p>
        <p className="text-xs text-muted-foreground mt-1">
          Isso adapta menus, nomenclaturas e módulos ao seu tipo de negócio. Você pode alterar depois.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {TIPOS_EMPRESA.map((tipo) => {
          const selected = tipoEmpresa === tipo.slug;
          return (
            <Card
              key={tipo.slug}
              onClick={() => onSelect(tipo.slug)}
              className={`relative cursor-pointer transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${
                selected
                  ? "border-primary ring-2 ring-primary/20 shadow-md"
                  : "border-border hover:border-muted-foreground/30"
              }`}
            >
              {selected && (
                <div className="absolute top-2 right-2">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                    <Check className="h-3 w-3 text-primary-foreground" />
                  </div>
                </div>
              )}
              <CardHeader className="pb-2 pt-5">
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg mb-2 ${
                  selected ? "gradient-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}>
                  {ICON_MAP[tipo.slug]}
                </div>
                <CardTitle className="text-base">{tipo.nome}</CardTitle>
                <CardDescription className="text-xs">{tipo.descricao}</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 pb-4">
                <div className="flex flex-wrap gap-1">
                  {tipo.exemplos.map((ex, i) => (
                    <Badge key={i} variant="outline" className="text-[10px] font-normal">
                      {ex}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex justify-center mt-8">
        <Button onClick={onContinue} size="lg" className="min-w-[200px]">
          Continuar – Escolher plano
        </Button>
      </div>
    </div>
  );
}
