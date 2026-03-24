import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { TrialBanner } from "@/components/TrialBanner";
import { ManutencaoBanner } from "@/components/ManutencaoBanner";
import { GlobalSearch } from "@/components/GlobalSearch";
import { NotificationDropdown } from "@/components/NotificationDropdown";
import { OnboardingHelpButton } from "@/components/OnboardingChecklist";

export function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <TrialBanner />
          <ManutencaoBanner />
          <header className="h-14 flex items-center justify-between border-b border-border px-5 bg-card sticky top-0 z-10">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground transition-colors" />
              <div className="hidden sm:block">
                <GlobalSearch />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <OnboardingHelpButton />
              <NotificationDropdown />
            </div>
          </header>
          <main className="flex-1 p-5 md:p-8 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
