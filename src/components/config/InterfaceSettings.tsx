import { useState, useEffect } from "react";
import { GripVertical, RotateCcw, Sun, Moon, Monitor, Table2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useSidebarPreferences, type SidebarSpacing } from "@/hooks/useSidebarPreferences";
import { useTheme } from "@/contexts/ThemeContext";
import { toast } from "sonner";

const CATEGORY_LABELS: Record<string, string> = {
  principal: "Principal (Dashboard)",
  cadastros: "Cadastros",
  operacoes: "Operações",
  financeiro: "Financeiro",
  gestao: "Gestão",
  sistema: "Sistema",
};

const SPACING_OPTIONS: { value: SidebarSpacing; label: string; description: string }[] = [
  { value: "compact", label: "Compacto", description: "Categorias mais próximas, menos espaço" },
  { value: "normal", label: "Normal", description: "Espaçamento padrão do sistema" },
  { value: "spaced", label: "Espaçado", description: "Mais espaço entre categorias" },
];

export function InterfaceSettings() {
  const { preferences, setCategoryOrder, setSpacing, resetToDefault, DEFAULT_CATEGORY_ORDER } = useSidebarPreferences();
  const { theme, setTheme, tableTheme, setTableTheme } = useTheme();
  const [localOrder, setLocalOrder] = useState<string[]>(preferences.categoryOrder);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  useEffect(() => {
    setLocalOrder(preferences.categoryOrder);
  }, [preferences.categoryOrder]);

  const handleDragStart = (idx: number) => {
    setDragIdx(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    setDragOverIdx(idx);
  };

  const handleDrop = (idx: number) => {
    if (dragIdx === null || dragIdx === idx) {
      setDragIdx(null);
      setDragOverIdx(null);
      return;
    }
    const newOrder = [...localOrder];
    const [moved] = newOrder.splice(dragIdx, 1);
    newOrder.splice(idx, 0, moved);
    setLocalOrder(newOrder);
    setCategoryOrder(newOrder);
    setDragIdx(null);
    setDragOverIdx(null);
    toast.success("Ordem das categorias atualizada");
  };

  const handleDragEnd = () => {
    setDragIdx(null);
    setDragOverIdx(null);
  };

  const handleReset = () => {
    resetToDefault();
    setLocalOrder(DEFAULT_CATEGORY_ORDER);
    setTheme("light");
    setTableTheme("light");
    toast.success("Configurações de interface restauradas");
  };

  return (
    <div className="space-y-6">
      {/* System Theme */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Sun className="h-4 w-4 text-primary" />
            Tema do Sistema
          </CardTitle>
          <CardDescription>
            Escolha o tema visual para toda a interface do sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setTheme("light");
                toast.success("Tema claro ativado");
              }}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 transition-all ${
                theme === "light"
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <Sun className={`h-5 w-5 ${theme === "light" ? "text-primary" : "text-muted-foreground"}`} />
              <div className="text-left">
                <span className="text-sm font-semibold">Claro</span>
                <p className="text-xs text-muted-foreground">Fundo branco, ideal para ambientes iluminados</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setTheme("dark");
                toast.success("Tema escuro ativado");
              }}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 transition-all ${
                theme === "dark"
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <Moon className={`h-5 w-5 ${theme === "dark" ? "text-primary" : "text-muted-foreground"}`} />
              <div className="text-left">
                <span className="text-sm font-semibold">Escuro</span>
                <p className="text-xs text-muted-foreground">Fundo escuro, reduz cansaço visual</p>
              </div>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Table Theme */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Table2 className="h-4 w-4 text-primary" />
            Tema das Tabelas e Categorias
          </CardTitle>
          <CardDescription>
            Controle independente do tema visual das tabelas de dados.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setTableTheme("light");
                toast.success("Tabelas em tema claro");
              }}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 transition-all ${
                tableTheme === "light"
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <Sun className={`h-5 w-5 ${tableTheme === "light" ? "text-primary" : "text-muted-foreground"}`} />
              <div className="text-left">
                <span className="text-sm font-semibold">Claro</span>
                <p className="text-xs text-muted-foreground">Tabelas com fundo claro</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setTableTheme("dark");
                toast.success("Tabelas em tema escuro");
              }}
              className={`flex items-center gap-3 rounded-xl border-2 p-4 transition-all ${
                tableTheme === "dark"
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <Moon className={`h-5 w-5 ${tableTheme === "dark" ? "text-primary" : "text-muted-foreground"}`} />
              <div className="text-left">
                <span className="text-sm font-semibold">Escuro</span>
                <p className="text-xs text-muted-foreground">Tabelas com fundo escuro</p>
              </div>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Category Reorder */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <GripVertical className="h-4 w-4 text-primary" />
            Ordem das Categorias da Sidebar
          </CardTitle>
          <CardDescription>
            Arraste e solte para reorganizar as categorias do menu lateral conforme sua preferência.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            {localOrder.map((catKey, idx) => (
              <div
                key={catKey}
                draggable
                onDragStart={() => handleDragStart(idx)}
                onDragOver={(e) => handleDragOver(e, idx)}
                onDrop={() => handleDrop(idx)}
                onDragEnd={handleDragEnd}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 cursor-grab active:cursor-grabbing transition-all duration-150 ${
                  dragIdx === idx
                    ? "opacity-50 border-primary bg-primary/5"
                    : dragOverIdx === idx
                    ? "border-primary/50 bg-primary/5"
                    : "border-border bg-card hover:bg-muted/50"
                }`}
              >
                <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <span className="text-sm font-medium text-foreground">
                  {CATEGORY_LABELS[catKey] || catKey}
                </span>
                <span className="ml-auto text-[10px] text-muted-foreground uppercase tracking-wider">
                  {idx + 1}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Spacing */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Espaçamento do Menu</CardTitle>
          <CardDescription>
            Ajuste a distância entre as categorias da sidebar.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SPACING_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setSpacing(opt.value);
                  toast.success(`Espaçamento alterado para "${opt.label}"`);
                }}
                className={`flex flex-col items-start rounded-xl border-2 p-4 transition-all ${
                  preferences.spacing === opt.value
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <span className="text-sm font-semibold">{opt.label}</span>
                <span className="text-xs text-muted-foreground mt-0.5">{opt.description}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Reset */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Restaurar padrão</p>
              <p className="text-xs text-muted-foreground">Volta a ordem, espaçamento e temas para o padrão do sistema.</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5">
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
