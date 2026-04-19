import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center">
          <span className="text-6xl mb-4" role="img" aria-label="Erro">
            😕
          </span>
          <h2 className="text-2xl font-bold text-foreground mb-2">Algo deu errado</h2>
          <p className="text-sm text-muted-foreground max-w-sm mb-6">
            Tente recarregar a página. Se o problema persistir, avise sua professora.
          </p>
          <button
            onClick={() => (window.location.href = "/")}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors"
          >
            Recarregar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
