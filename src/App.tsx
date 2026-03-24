import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { SidebarPreferencesProvider } from "@/hooks/useSidebarPreferences";
import { ProtectedRoute, SuperAdminRoute } from "@/components/ProtectedRoute";
import { LicenseGuard } from "@/components/LicenseGuard";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppLayout } from "@/components/AppLayout";
import Dashboard from "./pages/Dashboard";
import Clientes from "./pages/Clientes";
import Fornecedores from "./pages/Fornecedores";
import Produtos from "./pages/Produtos";
import Servicos from "./pages/Servicos";
import OrdensServico from "./pages/OrdensServico";
import Agenda from "./pages/Agenda";
import Vendas from "./pages/Vendas";
import Relatorios from "./pages/Relatorios";
import EntradasEstoque from "./pages/EntradasEstoque";
import Financeiro from "./pages/Financeiro";
import Usuarios from "./pages/Usuarios";
import Configuracoes from "./pages/Configuracoes";
import Planos from "./pages/Planos";
import MeuPlano from "./pages/MeuPlano";
import AdminGlobal from "./pages/AdminGlobal";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import NotFound from "./pages/NotFound";
import OsPublica from "./pages/OsPublica";
import LogAtividades from "./pages/LogAtividades";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <ThemeProvider>
            <SidebarPreferencesProvider>
            <LicenseGuard>
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/os/:numero" element={<OsPublica />} />

              {/* Protected routes */}
              <Route path="/" element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
              <Route path="/clientes" element={<ProtectedRoute><AppLayout><Clientes /></AppLayout></ProtectedRoute>} />
              <Route path="/fornecedores" element={<ProtectedRoute><AppLayout><Fornecedores /></AppLayout></ProtectedRoute>} />
              <Route path="/produtos" element={<ProtectedRoute><AppLayout><Produtos /></AppLayout></ProtectedRoute>} />
              <Route path="/servicos" element={<ProtectedRoute><AppLayout><Servicos /></AppLayout></ProtectedRoute>} />
              <Route path="/ordens" element={<ProtectedRoute><AppLayout><OrdensServico /></AppLayout></ProtectedRoute>} />
              <Route path="/agenda" element={<ProtectedRoute><AppLayout><Agenda /></AppLayout></ProtectedRoute>} />
              <Route path="/vendas" element={<ProtectedRoute><AppLayout><Vendas /></AppLayout></ProtectedRoute>} />
              <Route path="/relatorios" element={<ProtectedRoute><AppLayout><Relatorios /></AppLayout></ProtectedRoute>} />
              <Route path="/entradas-estoque" element={<ProtectedRoute><AppLayout><EntradasEstoque /></AppLayout></ProtectedRoute>} />
              <Route path="/financeiro" element={<ProtectedRoute><AppLayout><Financeiro /></AppLayout></ProtectedRoute>} />
              <Route path="/usuarios" element={<ProtectedRoute><AppLayout><Usuarios /></AppLayout></ProtectedRoute>} />
              <Route path="/configuracoes" element={<ProtectedRoute><AppLayout><Configuracoes /></AppLayout></ProtectedRoute>} />
              <Route path="/planos" element={<ProtectedRoute><AppLayout><Planos /></AppLayout></ProtectedRoute>} />
              <Route path="/meu-plano" element={<ProtectedRoute><AppLayout><MeuPlano /></AppLayout></ProtectedRoute>} />
              <Route path="/log-atividades" element={<ProtectedRoute><AppLayout><LogAtividades /></AppLayout></ProtectedRoute>} />

              {/* Super admin only */}
              <Route path="/admin" element={<ProtectedRoute><SuperAdminRoute><AppLayout><AdminGlobal /></AppLayout></SuperAdminRoute></ProtectedRoute>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
            </LicenseGuard>
            </SidebarPreferencesProvider>
            </ThemeProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
