import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";

const TeacherSignup = () => {
  const navigate = useNavigate();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [autoApproved, setAutoApproved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const resp = await supabase.functions.invoke('signup-professor', {
        body: { nome, email, password },
      });
      console.log("signup-professor response:", resp);
      const dataResp = (resp as any).data ?? null;
      const invokeErr = (resp as any).error ?? null;
      if (invokeErr) throw invokeErr;
      if (dataResp && dataResp.ok) {
        if (dataResp.autoApproved) setAutoApproved(true);
        setSuccess(true);
      } else {
        throw new Error((dataResp && (dataResp.error || dataResp.message)) || "Unknown signup error");
      }
    } catch (err) {
      console.error("Signup error:", err);
      const msg = (err as Error).message?.toLowerCase() ?? "";
      if (msg.includes("rate limit") || msg.includes("too many") || msg.includes("429")) {
        setError(
          "Limite de envio de e-mails atingido. Aguarde alguns minutos antes de tentar novamente."
        );
      } else if (msg.includes("registered") || msg.includes("already")) {
        setError("Este e-mail já está cadastrado.");
      } else if (msg.includes("password")) {
        setError("Senha inválida. Use ao menos 8 caracteres.");
      } else {
        setError("Não foi possível criar a conta. Tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container flex min-h-[calc(100vh-3.5rem)] items-center justify-center py-8">
          <div className="w-full max-w-sm fluenco-card text-center space-y-4">
            {autoApproved ? (
              <>
                <div className="text-4xl">✅</div>
                <h1 className="text-xl font-bold">Conta criada e aprovada</h1>
                <p className="text-sm text-muted-foreground">
                  Sua conta foi criada e aprovada automaticamente. Você já pode entrar usando seu e-mail e senha.
                </p>
              </>
            ) : (
              <>
                <div className="text-4xl">📩</div>
                <h1 className="text-xl font-bold">Confirme seu e-mail</h1>
                <p className="text-sm text-muted-foreground">
                  Enviamos um link de confirmação para <strong>{email}</strong>. Clique no link para
                  ativar sua conta. Após confirmar, sua conta entrará em análise pela equipe Fluenco.
                </p>
              </>
            )}
            <button
              onClick={() => navigate("/")}
              className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors"
            >
              Voltar ao login
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container flex min-h-[calc(100vh-3.5rem)] items-center justify-center py-8">
        <div className="w-full max-w-sm space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold">Cadastro de professor</h1>
            <p className="text-muted-foreground text-sm">
              Crie sua conta. A liberação é feita pela equipe Fluenco.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="fluenco-card space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor="nome">Nome completo</label>
              <input id="nome" type="text" value={nome} onChange={(e) => setNome(e.target.value)} required
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor="email">E-mail</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor="password">Senha</label>
              <input id="password" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
              <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres.</p>
            </div>
            {error && <p className="text-sm text-destructive text-center">{error}</p>}
            <button type="submit" disabled={loading}
              className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors disabled:opacity-50">
              {loading ? "Criando conta..." : "Criar conta"}
            </button>
          </form>
          <p className="text-center text-xs text-muted-foreground">
            Já tem conta?{" "}
            <Link to="/" className="font-semibold text-primary hover:underline">Entrar</Link>
          </p>
        </div>
      </main>
    </div>
  );
};

export default TeacherSignup;