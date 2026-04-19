import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import StudentBottomNav from "@/components/StudentBottomNav";
import StreakRiskBanner from "@/components/StreakRiskBanner";
import StreakResetModal from "@/components/StreakResetModal";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { molduraClasses } from "@/lib/ranking-utils";

interface Atividade {
  id: string;
  titulo: string;
  prazo: string;
}

interface RankingItem {
  id: string;
  nome: string;
  francs: number;
}

interface CenarioCard {
  id: string;
  slug: string;
  titulo: string;
  descricao: string | null;
  totalFases: number;
  ultimaFase: number;
  concluido: boolean;
}

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { signOut, profile } = useAuth();

  const [atividades, setAtividades] = useState<Atividade[]>([]);
  const [ranking, setRanking] = useState<RankingItem[]>([]);
  const [cenarios, setCenarios] = useState<CenarioCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const hoje = new Date().toISOString().split("T")[0];
  const ontem = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  const streakEmRisco =
    !!profile && profile.ultimo_acesso === ontem && profile.streak > 0;

  // Show "streak zerado" modal once per session if applicable
  useEffect(() => {
    if (!profile) return;
    const jaExibiu = sessionStorage.getItem("streak_modal_exibido");
    if (jaExibiu) return;
    if (
      profile.ultimo_acesso &&
      profile.ultimo_acesso !== hoje &&
      profile.ultimo_acesso !== ontem &&
      profile.streak === 0
    ) {
      // streak was reset previously — show informational modal
      setResetModalOpen(true);
      sessionStorage.setItem("streak_modal_exibido", "true");
    }
  }, [profile, hoje, ontem]);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(false);

    try {
      const today = new Date().toISOString().split("T")[0];

      const [atividadesRes, rankingRes, cenariosRes, progressoRes] = await Promise.all([
        supabase
          .from("atividades")
          .select("id, titulo, prazo, entregas(id, status)")
          .eq("turma_id", profile.turma_id!)
          .eq("publicada", true)
          .gte("prazo", today)
          .order("prazo"),
        supabase
          .from("profiles")
          .select("id, nome, francs")
          .eq("turma_id", profile.turma_id!)
          .eq("role", "aluno")
          .order("francs", { ascending: false })
          .limit(5),
        supabase
          .from("cenarios")
          .select("id, slug, titulo, descricao, ordem, fases(id)")
          .eq("ativo", true)
          .order("ordem"),
        supabase
          .from("progresso_aluno")
          .select("cenario_id, ultima_fase_concluida, concluido")
          .eq("aluno_id", profile.id),
      ]);

      if (atividadesRes.error) throw atividadesRes.error;
      if (rankingRes.error) throw rankingRes.error;
      if (cenariosRes.error) throw cenariosRes.error;
      if (progressoRes.error) throw progressoRes.error;

      // Filter: only show activities without a completed delivery by this student
      const pendentes = (atividadesRes.data || []).filter((a: any) => {
        const entregas = a.entregas as any[] | null;
        if (!entregas || entregas.length === 0) return true;
        return !entregas.some(
          (e: any) => e.status === "entregue" || e.status === "corrigida"
        );
      });

      const progressoMap = new Map(
        (progressoRes.data || []).map((p: any) => [p.cenario_id, p])
      );
      const cenariosMapeados: CenarioCard[] = (cenariosRes.data || []).map((c: any) => {
        const prog = progressoMap.get(c.id);
        return {
          id: c.id,
          slug: c.slug,
          titulo: c.titulo,
          descricao: c.descricao,
          totalFases: c.fases?.length ?? 0,
          ultimaFase: prog?.ultima_fase_concluida ?? 0,
          concluido: prog?.concluido ?? false,
        };
      });

      setAtividades(pendentes);
      setRanking(rankingRes.data || []);
      setCenarios(cenariosMapeados);
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const initials = profile?.nome
    ? profile.nome.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()
    : "?";

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header
        rightContent={
          <>
            <Link
              to="/aluno/perfil"
              aria-label="Ver meu perfil"
              className={`h-9 w-9 rounded-full bg-white/15 text-white font-bold flex items-center justify-center text-base hover:bg-white/25 transition-colors ${molduraClasses(profile?.moldura_equipada)}`}
            >
              {profile?.avatar_equipado || initials}
            </Link>
            <button onClick={handleLogout} className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors">
              Sair
            </button>
          </>
        }
      />
      <StreakResetModal
        open={resetModalOpen}
        onOpenChange={setResetModalOpen}
        streakAnterior={0}
      />
      <main className="container py-6 space-y-6 max-w-2xl">
        {streakEmRisco && profile && <StreakRiskBanner streak={profile.streak} />}

        {/* Student info bar */}
        <div className="fluenco-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/aluno/perfil"
              className={`h-10 w-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-base ${molduraClasses(profile?.moldura_equipada)}`}
            >
              {profile?.avatar_equipado || initials}
            </Link>
            <div>
              <p className="font-semibold text-sm text-foreground">{profile?.nome}</p>
              <p className="text-xs text-muted-foreground">Aluno</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm flex-wrap justify-end">
            {(profile?.protecoes_streak ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-foreground font-semibold text-xs">
                🛡️ {profile?.protecoes_streak}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-streak-bg px-3 py-1 text-streak-text font-semibold text-xs">
              🔥 {profile?.streak ?? 0} dias
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-francs-bg px-3 py-1 text-francs-text font-semibold text-xs">
              💰 {profile?.francs ?? 0} Francs
            </span>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="rounded-xl bg-streak-bg border border-accent p-3 flex items-center justify-between">
            <p className="text-sm text-streak-text">Não foi possível carregar os dados. Tente novamente.</p>
            <button onClick={fetchData} className="text-xs font-semibold text-accent hover:underline">
              Tentar novamente
            </button>
          </div>
        )}

        {/* Pending activities */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">Atividades pendentes</h2>
          {loading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
            </div>
          ) : atividades.length === 0 ? (
            <div className="fluenco-card text-center py-6">
              <p className="text-sm text-muted-foreground">Nenhuma atividade pendente. Aproveite para praticar nas lições!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {atividades.map((act) => (
                <div key={act.id} className="fluenco-card flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm truncate text-foreground">{act.titulo}</p>
                    <p className="text-xs text-muted-foreground">
                      Prazo: {format(new Date(act.prazo + "T00:00:00"), "dd/MM/yyyy")}
                    </p>
                  </div>
                  <Link
                    to={`/aluno/atividade/${act.id}`}
                    className="shrink-0 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors"
                  >
                    Responder
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Lições situacionais */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">Lições situacionais</h2>
          {loading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
            </div>
          ) : cenarios.length === 0 ? (
            <div className="fluenco-card text-center py-6">
              <p className="text-sm text-muted-foreground">Nenhum cenário disponível ainda.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {cenarios.map((c) => {
                const pct = c.totalFases > 0 ? (c.ultimaFase / c.totalFases) * 100 : 0;
                const iniciado = c.ultimaFase > 0;
                let label = "Começar";
                let btnCls = "bg-accent text-accent-foreground hover:bg-accent-hover";
                if (c.concluido) {
                  label = "Revisar";
                  btnCls = "bg-muted text-foreground hover:bg-muted/70";
                } else if (iniciado) {
                  label = "Continuar";
                  btnCls = "bg-primary text-primary-foreground hover:bg-primary-hover";
                }
                return (
                  <div key={c.id} className="fluenco-card space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm text-foreground">{c.titulo}</p>
                          {c.concluido && (
                            <span className="rounded-full bg-success/15 text-success text-[10px] font-bold px-2 py-0.5">
                              Concluído ✓
                            </span>
                          )}
                        </div>
                        {c.descricao && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{c.descricao}</p>
                        )}
                      </div>
                      <button
                        onClick={() => navigate(`/aluno/licao/${c.slug}`)}
                        className={`shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${btnCls}`}
                      >
                        {label}
                      </button>
                    </div>
                    {iniciado && !c.concluido && (
                      <div className="space-y-1">
                        <ProgressBar value={pct} />
                        <p className="text-[11px] text-muted-foreground text-right">
                          Fase {c.ultimaFase} de {c.totalFases}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>


        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">Ranking da turma</h2>
          {loading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : ranking.length === 0 ? (
            <div className="fluenco-card text-center py-6">
              <p className="text-sm text-muted-foreground">Nenhum dado de ranking disponível.</p>
            </div>
          ) : (
            <div className="fluenco-card divide-y divide-border">
              {ranking.map((student, idx) => {
                const isMe = student.id === profile?.id;
                return (
                  <div
                    key={student.id}
                    className={`flex items-center gap-3 py-3 first:pt-0 last:pb-0 ${isMe ? "bg-primary/5 -mx-4 px-4 rounded-lg" : ""}`}
                  >
                    <span className={`w-6 text-center font-bold text-sm ${idx < 3 ? "text-accent" : "text-muted-foreground"}`}>
                      {idx + 1}º
                    </span>
                    <div className="h-8 w-8 rounded-full bg-muted text-muted-foreground font-semibold flex items-center justify-center text-xs">
                      {student.nome.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                    </div>
                    <span className={`flex-1 text-sm ${isMe ? "font-bold text-foreground" : "font-medium text-foreground"}`}>
                      {student.nome} {isMe && "(você)"}
                    </span>
                    <span className="text-sm font-semibold text-primary">{student.francs} pts</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
      <StudentBottomNav />
    </div>
  );
};

export default StudentDashboard;
