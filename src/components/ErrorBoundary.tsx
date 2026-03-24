import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

// DOM manipulation errors from Radix UI portal cleanup are non-fatal
// and should NOT crash the entire app
const isNonFatalDOMError = (error: Error): boolean => {
  const msg = error.message || "";
  return (
    msg.includes("removeChild") ||
    msg.includes("insertBefore") ||
    msg.includes("appendChild") ||
    msg.includes("The node to be removed is not a child of this node") ||
    msg.includes("Failed to execute 'removeChild'") ||
    msg.includes("Failed to execute 'insertBefore'")
  );
};

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State | null {
    // Ignore non-fatal DOM errors from Radix portals
    if (isNonFatalDOMError(error)) {
      console.warn("[ErrorBoundary] Erro DOM não-fatal ignorado:", error.message);
      return null; // Don't update state = don't show error screen
    }
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    if (isNonFatalDOMError(error)) {
      console.warn("[ErrorBoundary] Erro DOM não-fatal capturado e ignorado:", error.message);
      return; // Don't log as critical
    }
    console.error("[ErrorBoundary] Erro capturado:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
          <div className="max-w-md w-full text-center space-y-6">
            <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-foreground">Algo deu errado</h2>
              <p className="text-sm text-muted-foreground">
                Ocorreu um erro inesperado. Tente recarregar a página.
              </p>
              {this.state.error && (
                <p className="text-xs text-muted-foreground/70 font-mono mt-2 p-2 bg-muted rounded">
                  {this.state.error.message}
                </p>
              )}
            </div>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={this.handleReset} className="gap-2">
                Tentar novamente
              </Button>
              <Button onClick={this.handleReload} className="gap-2">
                <RefreshCw className="h-4 w-4" /> Recarregar página
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
