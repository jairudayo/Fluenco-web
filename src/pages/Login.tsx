import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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

          <div className="fluenco-card space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="password">Senha</label>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              />
            </div>

            <div className="space-y-2 pt-2">
              <button
                onClick={() => navigate("/aluno")}
                className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
              >
                Entrar como aluno
              </button>
              <button
                onClick={() => navigate("/professor")}
                className="w-full h-11 rounded-lg bg-secondary text-secondary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
              >
                Entrar como professor
              </button>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            Plataforma do CEL — Centro de Estudo de Línguas
          </p>
        </div>
      </main>
    </div>
  );
};

export default Login;
