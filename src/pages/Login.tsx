import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import Header from "@/components/Header";

const Login = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (!authLoading && user && profile) {
    const dest =
      profile.status === "pending"
        ? "/aguardando-aprovacao"
        : profile.role === "professor"
        ? "/professor"
        : profile.role === "admin"
        ? "/admin"
        : "/aluno";
    navigate(dest, { replace: true });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { role, status } = await signIn(email, password);
      if (status === "pending") {
        navigate("/aguardando-aprovacao", { replace: true });
      } else {
        navigate(role === "professor" ? "/professor" : role === "admin" ? "/admin" : "/aluno", { replace: true });
      }
    } catch {
      setError("E-mail ou senha incorretos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container flex min-h-[calc(100vh-3.5rem)] items-center justify-center py-8">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold">
              Fluen<span className="text-primary">co</span>
            </h1>
            <p className="text-muted-foreground text-sm">
              Aprenda francês de forma divertida e contextualizada
            </p>
          </div>

          <form onSubmit={handleSubmit} className="fluenco-card space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor="password">Senha</label>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              />
            </div>

            {error && (
              <p className="text-sm text-destructive text-center">{error}</p>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors disabled:opacity-50"
              >
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </div>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            É professor?{" "}
            <Link to="/cadastro-professor" className="font-semibold text-primary hover:underline">
              Criar conta
            </Link>
          </p>

          <p className="text-center text-xs text-muted-foreground">
            Plataforma do CEL — Centro de Estudo de Línguas
          </p>
        </div>
      </main>
    </div>
  );
};

export default Login;
