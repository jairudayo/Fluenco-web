import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { format, isPast } from "date-fns";
import { Eye } from "lucide-react";

interface Turma {
  id: string;
  nome: string;
  alunoCount: number;
  base_level: string;
  alunos: { id: string; nome: string; current_level: string }[];
}

interface Atividade {
  id: string;
  titulo: string;
  prazo: string;
  publicada: boolean;
  turma_nome: string;
  turma_id: string;
  entregas_count: number;
  total_alunos: number;
  pendentes_correcao: number;
}

const TeacherDashboard = () => {
  const navigate = useNavigate();
  const { signOut, profile } = useAuth();
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [atividades, setAtividades] = useState<Atividade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);

    try {
      // Fetch turmas
      const { data: turmasData, error: turmasErr } = await supabase
        .from("turmas")
        .select("*")
        .eq("professor_id", profile.id)
        .order("nome");

      if (turmasErr) throw turmasErr;

      // For each turma, count students
      const turmasWithCount: Turma[] = await Promise.all(
        (turmasData || []).map(async (t) => {
          const { data: alunos, count } = await supabase
            .from("profiles")
            .select("id, nome, current_level", { count: "exact" })
            .eq("turma_id", t.id)
            .eq("role", "aluno")
            .order("nome");
          return {
            id: t.id,
            nome: t.nome,
            alunoCount: count || 0,
            base_level: (t as any).base_level ?? "A1",
            alunos: (alunos ?? []).map((a: any) => ({
              id: a.id,
              nome: a.nome,
              current_level: a.current_level ?? "A1",
            })),
          };
        })
      );
      setTurmas(turmasWithCount);

      // Fetch atividades
      const { data: atvsData, error: atvsErr } = await supabase
        .from("atividades")
        .select("*, turmas(nome), entregas(count)")
        .eq("professor_id", profile.id)
        .order("criado_em", { ascending: false });

      if (atvsErr) throw atvsErr;

      // Map atividades with turma student count
      const turmaCountMap = new Map(turmasWithCount.map((t) => [t.id, t.alunoCount]));

      // For each activity, count pending corrections (open questions with correta = null)
      const mapped: Atividade[] = await Promise.all(
        (atvsData || []).map(async (a: any) => {
          // Get entregas ids for this activity
          const { data: entregasIds } = await supabase
            .from("entregas")
            .select("id")
            .eq("atividade_id", a.id);

          let pendentesCorrecao = 0;
          if (entregasIds && entregasIds.length > 0) {
            const { count } = await supabase
              .from("respostas")
              .select("*", { count: "exact", head: true })
              .is("correta", null)
              .in("entrega_id", entregasIds.map((e) => e.id));
            pendentesCorrecao = count || 0;
          }

          return {
            id: a.id,
            titulo: a.titulo,
            prazo: a.prazo,
            publicada: a.publicada,
            turma_nome: a.turmas?.nome || "",
            turma_id: a.turma_id,
            entregas_count: a.entregas?.[0]?.count || 0,
            total_alunos: turmaCountMap.get(a.turma_id) || 0,
            pendentes_correcao: pendentesCorrecao,
          };
        })
      );
      setAtividades(mapped);
    } catch {
      setError("Não foi possível carregar os dados. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const initials = profile?.nome
    ? profile.nome
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "??";

  return (
    <div className="min-h-screen bg-background">
      <Header
        rightContent={
          <button onClick={handleLogout} className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">
            Sair
          </button>
        }
      />
      <main className="container py-6 space-y-6 max-w-2xl">
        {/* Error banner */}
        {error && (
          <div className="rounded-xl bg-streak-bg border border-streak-text/20 px-4 py-3 flex items-center justify-between">
            <p className="text-sm text-streak-text">{error}</p>
            <button
              onClick={fetchData}
              className="text-xs font-semibold text-streak-text underline hover:no-underline"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Teacher info */}
        <div className="fluenco-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm">
              {initials}
            </div>
            <div>
              <p className="font-semibold text-sm">
                {profile?.nome ? `Prof. ${profile.nome}` : "Professor"}
              </p>
              <p className="text-xs text-muted-foreground">
                {loading ? "..." : `${turmas.length} turma${turmas.length !== 1 ? "s" : ""}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/professor/convidar-aluno"
              className="rounded-lg border border-primary/30 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/5 transition-colors"
            >
              + Aluno
            </Link>
            <Link
              to="/professor/nova-atividade"
              className="rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
            >
              + Atividade
            </Link>
          </div>
        </div>

        {/* Classes */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Minhas turmas</h2>
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-20 rounded-xl bg-francs-bg" />
              ))}
            </div>
          ) : turmas.length === 0 ? (
            <div className="fluenco-card text-center py-8">
              <p className="text-sm text-muted-foreground">Nenhuma turma vinculada ao seu perfil</p>
            </div>
          ) : (
            <div className="space-y-3">
              {turmas.map((cls) => (
                <div key={cls.id} className="fluenco-card space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm">{cls.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {cls.alunoCount} aluno{cls.alunoCount !== 1 ? "s" : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-primary/10 text-primary text-xs font-bold px-2.5 py-1">
                      Base {cls.base_level}
                    </span>
                  </div>
                  {cls.alunos.length > 0 && (
                    <ul className="divide-y divide-border">
                      {cls.alunos.map((a) => {
                        const aheadOfBase = a.current_level !== cls.base_level;
                        return (
                          <li key={a.id} className="flex items-center justify-between py-2">
                            <span className="text-sm text-foreground truncate">{a.nome || "(sem nome)"}</span>
                            <span
                              className={`shrink-0 rounded-full text-[11px] font-bold px-2 py-0.5 ${
                                aheadOfBase
                                  ? "bg-accent/15 text-accent"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {a.current_level}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Activities */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Atividades criadas</h2>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 rounded-xl bg-francs-bg" />
              ))}
            </div>
          ) : atividades.length === 0 ? (
            <div className="fluenco-card text-center py-8 space-y-3">
              <p className="text-sm text-muted-foreground">Nenhuma atividade criada ainda</p>
              <Link
                to="/professor/nova-atividade"
                className="inline-block rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
              >
                Criar primeira atividade
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {atividades.map((act) => {
                const pct = act.total_alunos > 0 ? Math.round((act.entregas_count / act.total_alunos) * 100) : 0;
                const encerrada = isPast(new Date(act.prazo + "T23:59:59"));
                return (
                  <div key={act.id} className="fluenco-card space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-sm">{act.titulo}</p>
                        <p className="text-xs text-muted-foreground">
                          {act.turma_nome} · Prazo: {format(new Date(act.prazo), "dd/MM/yyyy")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            encerrada
                              ? "bg-muted text-muted-foreground"
                              : "bg-francs-bg text-francs-text"
                          }`}
                        >
                          {encerrada ? "Encerrada" : "Aberta"}
                        </span>
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                          {act.entregas_count}/{act.total_alunos}
                        </span>
                      </div>
                    </div>
                    {/* Correction badge */}
                    {act.entregas_count > 0 && (
                      <div className="flex items-center justify-between">
                        {act.pendentes_correcao > 0 ? (
                          <span className="rounded-full bg-streak-bg px-2.5 py-1 text-xs font-medium text-streak-text">
                            {act.pendentes_correcao} aguardando correção
                          </span>
                        ) : (
                          <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
                            Todas corrigidas
                          </span>
                        )}
                        <Link
                          to={`/professor/atividade/${act.id}/entregas`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          <Eye className="h-3.5 w-3.5" /> Ver entregas
                        </Link>
                      </div>
                    )}
                    <div className="h-2 w-full rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct >= 80 ? "bg-success" : pct >= 50 ? "bg-accent" : "bg-destructive"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Delivery chart */}
        {!loading && atividades.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold">Taxa de entrega</h2>
            <div className="fluenco-card">
              <div className="space-y-3">
                {atividades.map((act) => {
                  const pct = act.total_alunos > 0 ? Math.round((act.entregas_count / act.total_alunos) * 100) : 0;
                  return (
                    <div key={act.id} className="flex items-center gap-3">
                      <span className="w-36 truncate text-xs text-muted-foreground">
                        {act.titulo.length > 20 ? act.titulo.substring(0, 20) + "..." : act.titulo}
                      </span>
                      <div className="flex-1 h-6 rounded bg-muted relative">
                        <div
                          className="h-full rounded bg-primary/80 flex items-center justify-end px-2"
                          style={{ width: `${pct}%` }}
                        >
                          {pct > 10 && (
                            <span className="text-[10px] font-semibold text-primary-foreground">{pct}%</span>
                          )}
                        </div>
                        {pct <= 10 && (
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-muted-foreground">
                            {pct}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default TeacherDashboard;
