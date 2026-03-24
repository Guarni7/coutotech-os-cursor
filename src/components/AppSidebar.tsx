import {
  LayoutDashboard, Users, Truck, Package, PackagePlus, Wrench, ClipboardList,
  CalendarDays, ShoppingCart, BarChart3, Settings, UserCog, ChevronDown,
  Zap, Shield, LogOut, Crown, DollarSign, History,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useModulos, MODULE_CATEGORIES, DEFAULT_MODULES, type ModuloCategoria } from "@/hooks/useModulos";
import { useEmpresa, normalizeTipoEmpresa } from "@/hooks/useEmpresa";
import { useSidebarPreferences } from "@/hooks/useSidebarPreferences";
import { getConfigForTipo } from "@/config/tipoEmpresaConfig";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const iconMap: Record<string, any> = {
  Users, Truck, Package, PackagePlus, Wrench, ClipboardList,
  CalendarDays, ShoppingCart, BarChart3, DollarSign, History,
};

const colorMap: Record<string, string> = {
  clientes: "text-info",
  fornecedores: "text-purple",
  produtos: "text-warning",
  servicos: "text-neon",
  ordens: "text-primary",
  agenda: "text-purple",
  vendas: "text-success",
  entradas_estoque: "text-warning",
  financeiro: "text-success",
  relatorios: "text-info",
  log_atividades: "text-muted-foreground",
};

const urlMap: Record<string, string> = {
  clientes: "/clientes",
  fornecedores: "/fornecedores",
  produtos: "/produtos",
  servicos: "/servicos",
  ordens: "/ordens",
  agenda: "/agenda",
  vendas: "/vendas",
  entradas_estoque: "/entradas-estoque",
  financeiro: "/financeiro",
  relatorios: "/relatorios",
  log_atividades: "/log-atividades",
};

const systemNavBase = [
  { title: "Meu Plano", url: "/meu-plano", icon: Crown, color: "text-warning", hideForSuperAdmin: true },
  { title: "Planos", url: "/planos", icon: Crown, color: "text-warning", hideForSuperAdmin: true },
  { title: "Usuários", url: "/usuarios", icon: UserCog, color: "text-muted-foreground" },
  { title: "Configurações", url: "/configuracoes", icon: Settings, color: "text-muted-foreground" },
];

const spacingClasses = {
  compact: { group: "py-0", gap: "gap-0", separator: "my-0.5", item: "py-1" },
  normal: { group: "py-1.5", gap: "gap-1.5", separator: "my-2", item: "py-2" },
  spaced: { group: "py-3", gap: "gap-3", separator: "my-3", item: "py-2.5" },
};

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = (path: string) => location.pathname === path;
  const { user, profile, isSuperAdmin, signOut } = useAuth();
  const { isModuloAtivo, getModuloNome, modulos } = useModulos();
  const { data: empresa } = useEmpresa();
  const tipoEmpresa = normalizeTipoEmpresa((empresa as any)?.tipo_empresa);
  const { preferences } = useSidebarPreferences();
  const tipoConfig = getConfigForTipo(tipoEmpresa);
  const sp = spacingClasses[preferences.spacing];

  // Build categorized modules
  const categorizedGroups = MODULE_CATEGORIES.map(cat => {
    const modulesInCat = DEFAULT_MODULES
      .filter(m => m.categoria === cat.key)
      .filter(m => {
        // If the user has explicitly set the module (row exists in empresa_modulos), respect that.
        // Otherwise, fall back to the tipo_empresa default visibility.
        const dbRow = modulos.find(em => em.modulo_slug === m.slug);
        if (dbRow) return dbRow.ativo;
        return tipoConfig.modulosVisiveis[m.slug as keyof typeof tipoConfig.modulosVisiveis] !== false;
      });

    const items = modulesInCat.map(m => ({
      title: getModuloNome(m.slug) || tipoConfig.moduleLabels[m.slug as keyof typeof tipoConfig.moduleLabels] || m.label,
      url: urlMap[m.slug] || `/${m.slug}`,
      icon: iconMap[m.icon] || ClipboardList,
      color: colorMap[m.slug] || "text-muted-foreground",
    }));

    return { ...cat, items };
  }).filter(g => g.items.length > 0);

  const filteredSystemNav = systemNavBase.filter(item => !item.hideForSuperAdmin || !isSuperAdmin);
  const allSystemNav = [
    ...filteredSystemNav,
    ...(isSuperAdmin ? [{ title: "Admin Global", url: "/admin", icon: Shield, color: "text-primary" }] : []),
  ];

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const initials = profile?.nome
    ? profile.nome.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()
    : user?.email?.[0]?.toUpperCase() || "U";

  const renderNavItem = (item: { title: string; url: string; icon: any; color: string }) => (
    <SidebarMenuItem key={item.url}>
      <SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.title}>
        <NavLink to={item.url} end={item.url === "/"} className={`group/nav rounded-lg px-3 ${sp.item} transition-all duration-200 hover:bg-sidebar-accent/70`} activeClassName="bg-sidebar-accent sidebar-glow-active text-sidebar-primary font-medium">
          <item.icon className={`h-[18px] w-[18px] transition-colors duration-200 ${isActive(item.url) ? 'text-sidebar-primary' : item.color + ' opacity-70 group-hover/nav:opacity-100'}`} />
          {!collapsed && (
            <span className={`text-[13px] ${isActive(item.url) ? 'text-sidebar-accent-foreground' : 'text-sidebar-foreground group-hover/nav:text-sidebar-accent-foreground'} transition-colors duration-200`}>
              {item.title}
            </span>
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  // Build section renderers keyed by category
  const renderDashboard = () => (
    <SidebarGroup key="principal" className={sp.group}>
      <SidebarGroupContent>
        <SidebarMenu className="space-y-px">
          {renderNavItem({ title: "Dashboard", url: "/", icon: LayoutDashboard, color: "text-primary" })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  const renderModuleGroup = (group: typeof categorizedGroups[number]) => (
    <SidebarGroup key={group.key} className={sp.group}>
      <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.2em] text-sidebar-foreground/40 font-semibold mb-0.5">
        {group.label}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="space-y-px">
          {group.items.map(renderNavItem)}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  const renderSystemGroup = () => (
    <SidebarGroup key="sistema" className={sp.group}>
      <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.2em] text-sidebar-foreground/40 font-semibold mb-0.5">
        Sistema
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="space-y-px">
          {allSystemNav.map((item) => {
            const isAdmin = item.url === "/admin";
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild isActive={isActive(item.url)} tooltip={item.title}>
                  <NavLink to={item.url} end className={`group/nav rounded-lg px-3 ${sp.item} transition-all duration-200 hover:bg-sidebar-accent/70 ${isAdmin ? 'border border-primary/30 bg-primary/5 hover:bg-primary/15' : ''}`} activeClassName="bg-sidebar-accent sidebar-glow-active text-sidebar-primary font-medium">
                    <item.icon className={`h-[18px] w-[18px] transition-colors duration-200 ${isActive(item.url) ? 'text-sidebar-primary' : isAdmin ? 'text-primary opacity-90' : item.color + ' opacity-70 group-hover/nav:opacity-100'}`} />
                    {!collapsed && (
                      <span className={`text-[13px] ${isAdmin && !isActive(item.url) ? 'text-primary font-medium' : ''} ${isActive(item.url) ? 'text-sidebar-accent-foreground' : isAdmin ? '' : 'text-sidebar-foreground group-hover/nav:text-sidebar-accent-foreground'} transition-colors duration-200`}>
                        {item.title}
                      </span>
                    )}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  // Map category keys to their renderers
  const moduleGroupMap = Object.fromEntries(categorizedGroups.map(g => [g.key, g]));

  const renderSection = (catKey: string) => {
    if (catKey === "principal") return renderDashboard();
    if (catKey === "sistema") return renderSystemGroup();
    const group = moduleGroupMap[catKey];
    if (group) return renderModuleGroup(group);
    return null;
  };

  // Sort sections by user preference
  const orderedSections = preferences.categoryOrder.filter(key => {
    if (key === "principal" || key === "sistema") return true;
    return !!moduleGroupMap[key];
  });

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary glow-primary">
            <Zap className="h-4.5 w-4.5 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-sm font-bold text-sidebar-accent-foreground font-mono tracking-tight gradient-text-primary">
                Coutotech-OS
              </span>
              <span className="text-[10px] text-sidebar-foreground/70">
                {tipoConfig.subtitulo}
              </span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className={`px-2 ${sp.gap}`}>
        {orderedSections.map((catKey, idx) => {
          const isBeforeSystem = orderedSections[idx + 1] === "sistema" || (idx === orderedSections.length - 2 && orderedSections[orderedSections.length - 1] === "sistema");
          return (
            <div key={catKey}>
              {renderSection(catKey)}
              {catKey !== "sistema" && idx < orderedSections.length - 1 && orderedSections[idx + 1] === "sistema" && (
                <div className={`mx-3 ${sp.separator} h-px bg-sidebar-border/50`} />
              )}
            </div>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="p-3">
        {!collapsed && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center gap-3 rounded-xl bg-sidebar-accent/60 border border-sidebar-border/50 p-3 transition-all duration-200 hover:bg-sidebar-accent/80 cursor-pointer">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary text-xs font-bold text-primary-foreground">
                  {initials}
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-xs font-semibold text-sidebar-accent-foreground truncate">
                    {profile?.nome || "Usuário"}
                  </span>
                  <span className="text-[10px] text-sidebar-foreground/60 truncate">
                    {user?.email || ""}
                  </span>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-sidebar-foreground/50" />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                <LogOut className="h-3.5 w-3.5 mr-2" />Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
