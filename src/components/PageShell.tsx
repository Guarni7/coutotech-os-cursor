import { ReactNode } from "react";
import { Plus, Search, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PageShellProps {
  title: string;
  description: string;
  icon: ReactNode;
  actionLabel?: string;
  showSearch?: boolean;
  children?: ReactNode;
}

export function PageShell({ title, description, icon, actionLabel, showSearch = false, children }: PageShellProps) {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10 text-primary">
            {icon}
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        {actionLabel && (
          <Button size="sm" className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            {actionLabel}
          </Button>
        )}
      </div>

      {showSearch && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Buscar..." className="h-8 pl-8 text-sm bg-secondary border-border/50" />
          </div>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
            <Filter className="h-3 w-3" />
            Filtros
          </Button>
        </div>
      )}

      {children || (
        <div className="glass-card p-12 text-center">
          <div className="text-muted-foreground/50 mb-2">{icon}</div>
          <p className="text-sm text-muted-foreground">
            Nenhum registro encontrado. Clique em "{actionLabel}" para começar.
          </p>
        </div>
      )}
    </div>
  );
}
