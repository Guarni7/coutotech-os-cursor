import { useState } from "react";
import { Bell, Clock, AlertTriangle, Package, ClipboardList, Users, CreditCard, TrendingUp, Calendar, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useNotifications, type SystemNotification, type NotificationType } from "@/hooks/useNotifications";
import { useNavigate } from "react-router-dom";

const typeStyles: Record<NotificationType, { bg: string; border: string; iconColor: string }> = {
  danger: {
    bg: "bg-destructive/10",
    border: "border-destructive/20",
    iconColor: "text-destructive",
  },
  warning: {
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  info: {
    bg: "bg-primary/10",
    border: "border-primary/20",
    iconColor: "text-primary",
  },
  success: {
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
};

const iconMap = {
  clock: Clock,
  "alert-triangle": AlertTriangle,
  package: Package,
  clipboard: ClipboardList,
  users: Users,
  "credit-card": CreditCard,
  "trending-up": TrendingUp,
  calendar: Calendar,
};

// Map notification IDs to routes for click-to-navigate
const routeMap: Record<string, string> = {
  "sub-expired": "/meu-plano",
  "trial-ending": "/planos",
  "sub-near-expiry": "/meu-plano",
  "limit-clientes-full": "/planos",
  "limit-clientes-near": "/clientes",
  "limit-ordens-full": "/planos",
  "limit-ordens-near": "/ordens",
  "limit-usuarios-full": "/planos",
  "overdue-os": "/ordens",
  "pending-approval": "/ordens",
  "low-stock": "/produtos",
  "agenda-hoje": "/agenda",
};

export function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const { notifications, totalCount, hasUrgent } = useNotifications();
  const navigate = useNavigate();

  const visible = notifications.filter((n) => !dismissed.has(n.id));
  const visibleCount = visible.length;

  const handleDismiss = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDismissed((prev) => new Set(prev).add(id));
  };

  const handleClick = (notif: SystemNotification) => {
    const route = routeMap[notif.id];
    if (route) {
      navigate(route);
      setOpen(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-200">
          <Bell className="h-4 w-4" />
          {visibleCount > 0 && (
            <span
              className={`absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-primary-foreground ${
                hasUrgent ? "bg-destructive" : "bg-primary"
              } animate-in zoom-in-50`}
            >
              {visibleCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" sideOffset={8}>
        <div className="px-4 py-3 border-b border-border">
          <h3 className="text-sm font-semibold">Notificações</h3>
          <p className="text-xs text-muted-foreground">
            {visibleCount > 0
              ? `${visibleCount} alerta${visibleCount > 1 ? "s" : ""} ativo${visibleCount > 1 ? "s" : ""}`
              : "Tudo em dia!"}
          </p>
        </div>

        {visibleCount > 0 ? (
          <ScrollArea className="max-h-[360px]">
            <div className="p-2 space-y-1.5">
              {visible.map((notif) => {
                const style = typeStyles[notif.type];
                const IconComp = iconMap[notif.icon];
                return (
                  <button
                    key={notif.id}
                    onClick={() => handleClick(notif)}
                    className={`w-full text-left rounded-lg p-3 border ${style.bg} ${style.border} hover:opacity-80 transition-all group relative`}
                  >
                    <div className="flex gap-2.5">
                      <div className={`mt-0.5 shrink-0 ${style.iconColor}`}>
                        <IconComp className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-tight">{notif.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-snug">{notif.description}</p>
                      </div>
                      <button
                        onClick={(e) => handleDismiss(notif.id, e)}
                        className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-background/50"
                      >
                        <X className="h-3 w-3 text-muted-foreground" />
                      </button>
                    </div>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        ) : (
          <div className="py-8 text-center">
            <Bell className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">Nenhuma notificação</p>
            <p className="text-xs text-muted-foreground/60 mt-0.5">O sistema está funcionando normalmente</p>
          </div>
        )}

        {dismissed.size > 0 && visibleCount < totalCount && (
          <div className="px-4 py-2 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-xs h-7"
              onClick={() => setDismissed(new Set())}
            >
              Mostrar {totalCount - visibleCount} oculta{totalCount - visibleCount > 1 ? "s" : ""}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
