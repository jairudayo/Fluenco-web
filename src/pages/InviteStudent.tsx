import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface Turma { id: string; nome: string; }

const InviteStudent = () => {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [turmaId, setTurmaId] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!profile) return;
    supabase.from("turmas").select("id, nome").eq("professor_id", profile.id).order("nome")
      .then(({ data }) => {
        setTurmas(data || []);
        if (data && data.length > 0) setTurmaId(data[0].id);
      });
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("invite-aluno", {
        body: { nome, email, turma_id: turmaId },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      setMsg({ type: "ok", text: `Convite enviado para ${email}.` });
      setNome("");
      setEmail("");
    } catch (err) {
      setMsg({ type: "err", text: (err as Error).message || "Falha ao enviar convite." });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header rightContent={
        <button onClick={handleLogout} className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">Sair</button>
      } />
      <main className="container py-6 max-w-md space-y-4">
        <Link to="/professor" className="text-sm text-primary hover:underline">← Voltar</Link>
        <h1 className="text-2xl font-bold">Convidar aluno</h1>
        <p className="text-sm text-muted-foreground">
          O aluno receberá um e-mail com link para definir a senha e acessar o app.
        </p>
        {turmas.length === 0 ? (
          <div className="fluenco-card text-sm text-muted-foreground">
            Você ainda não tem turmas vinculadas. Solicite à coordenação a criação de uma turma.
          </div>
        ) : (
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
              <label className="text-sm font-semibold" htmlFor="turma">Turma</label>
              <select id="turma" value={turmaId} onChange={(e) => setTurmaId(e.target.value)} required
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary">
                {turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </div>
            {msg && (
              <p className={`text-sm text-center ${msg.type === "ok" ? "text-success" : "text-destructive"}`}>
                {msg.text}
              </p>
            )}
            <button type="submit" disabled={loading}
              className="w-full h-11 rounded-lg bg-accent text-accent-foreground font-semibold text-sm hover:bg-accent-hover transition-colors disabled:opacity-50">
              {loading ? "Enviando convite..." : "Enviar convite"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
};

export default InviteStudent;