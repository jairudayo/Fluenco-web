import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";

const SetPassword = () => {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Supabase parses the invite/recovery token from the URL hash and creates a session.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
      else {
        // Wait briefly for onAuthStateChange (PASSWORD_RECOVERY / invite)
        const sub = supabase.auth.onAuthStateChange((_event, session) => {
          if (session) setReady(true);
        });
        setTimeout(() => sub.data.subscription.unsubscribe(), 5000);
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("A senha deve ter ao menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }
    setLoading(true);
    try {
      const { error: updErr } = await supabase.auth.updateUser({ password });
      if (updErr) throw updErr;
      navigate("/aluno", { replace: true });
    } catch (err) {
      setError((err as Error).message || "Não foi possível definir a senha.");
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
            <h1 className="text-2xl font-bold">Defina sua senha</h1>
            <p className="text-muted-foreground text-sm">
              Bem-vindo(a) ao Fluenco! Escolha uma senha para acessar sua conta.
            </p>
          </div>
          {!ready ? (
            <div className="fluenco-card text-center text-sm text-muted-foreground py-8">
              Validando seu convite...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="fluenco-card space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold" htmlFor="pw">Nova senha</label>
                <input id="pw" type="password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold" htmlFor="cpw">Confirmar senha</label>
                <input id="cpw" type="password" minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} required
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
              </div>
              {error && <p className="text-sm text-destructive text-center">{error}</p>}
              <button type="submit" disabled={loading}
                className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors disabled:opacity-50">
                {loading ? "Salvando..." : "Salvar senha e entrar"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};

export default SetPassword;