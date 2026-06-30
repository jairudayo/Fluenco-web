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
  const [msg, setMsg] = useState<{ type: "err"; text: string } | null>(null);
  const [success, setSuccess] = useState<{ nome: string; email: string } | null>(null);

  const TEMP_PASSWORD = "Fluenco@2026";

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
    setSuccess(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-aluno", {
        body: { nome, email, turma_id: turmaId },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      setSuccess({ nome, email });
      setNome("");
      setEmail("");
    } catch (err) {
      setMsg({ type: "err", text: (err as Error).message || "Falha ao cadastrar aluno." });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header rightContent={
        <button onClick={handleLogout} className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">Sair</button>
      } />
      <main className="container py-6 max-w-md space-y-4">
        <Link to="/professor" className="text-sm text-primary hover:underline">← Voltar</Link>
        <h1 className="text-2xl font-bold">Cadastrar aluno</h1>
        <p className="text-sm text-muted-foreground">
          A conta do aluno é criada na hora com uma senha temporária. Repasse a senha ao aluno
          (WhatsApp, em sala, etc.) — ele deverá trocá-la no primeiro acesso.
        </p>
        {success ? (
          <div className="fluenco-card space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">✅</span>
              <p className="font-semibold">Aluno cadastrado com sucesso!</p>
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{success.nome}</span> ({success.email}) já
              pode acessar o Fluenco.
            </p>
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-1">
              <p className="text-xs text-muted-foreground">Senha temporária (a mesma para todos os novos alunos):</p>
              <p className="text-lg font-bold tracking-wide text-primary select-all">{TEMP_PASSWORD}</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Repasse esta senha ao aluno. No primeiro acesso ele será obrigado a definir uma nova senha pessoal.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setSuccess(null)}
                className="flex-1 h-11 rounded-lg bg-accent text-accent-foreground font-semibold text-sm hover:bg-accent-hover transition-colors"
              >
                Cadastrar outro aluno
              </button>
              <Link
                to="/professor"
                className="flex-1 h-11 rounded-lg border border-input font-semibold text-sm flex items-center justify-center hover:bg-muted transition-colors"
              >
                Voltar ao painel
              </Link>
            </div>
          </div>
        ) : turmas.length === 0 ? (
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
              <p className="text-sm text-center text-destructive">
                {msg.text}
              </p>
            )}
            <button type="submit" disabled={loading}
              className="w-full h-11 rounded-lg bg-accent text-accent-foreground font-semibold text-sm hover:bg-accent-hover transition-colors disabled:opacity-50">
              {loading ? "Cadastrando aluno..." : "Cadastrar aluno"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
};

export default InviteStudent;