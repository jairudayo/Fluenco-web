import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { atualizarStreak } from "@/lib/licao-utils";
import { registrarPontosRanking } from "@/lib/ranking-utils";
import { getLessonById, getNextLesson, getLessonsByLevel, type CefrLevel, type Lesson } from "@/data/lessons";
import FaseDialogo from "@/components/licao/FaseDialogo";
import FaseMultiplaEscolha from "@/components/licao/FaseMultiplaEscolha";
import FaseLacuna from "@/components/licao/FaseLacuna";
import FaseDesafioFinal from "@/components/licao/FaseDesafioFinal";

const StudentLesson = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile, refreshProfile } = useAuth();

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [proximoId, setProximoId] = useState<string | null>(null);
  const [faseIndex, setFaseIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [transicao, setTransicao] = useState<{ francs: number; faseNum: number } | null>(null);
  const [francsAcumulados, setFrancsAcumulados] = useState(0);
  const [cenarioConcluido, setCenarioConcluido] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [levelUp, setLevelUp] = useState<{ from: CefrLevel; to: CefrLevel | null } | null>(null);

  const fetchProgress = useCallback(async () => {
    if (!id || !profile) return;
    setLoading(true);
    setNotFound(false);

    const l = getLessonById(id);
    if (!l) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLesson(l);
    setProximoId(getNextLesson(id)?.id ?? null);

    try {
      const { data: prog } = await (supabase as any)
        .from("lesson_progress")
        .select("phase_index, completed")
        .eq("user_id", profile.id)
        .eq("lesson_id", l.id)
        .maybeSingle();

      const ultima = prog?.phase_index ?? 0;
      const inicial = ultima >= l.phases.length ? 0 : ultima;
      setFaseIndex(inicial);
    } catch (e) {
      console.error(e);
      setFaseIndex(0);
    } finally {
      setLoading(false);
    }
  }, [id, profile]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  // Avisar antes de sair no meio da lição
  useEffect(() => {
    if (cenarioConcluido || !lesson) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [cenarioConcluido, lesson]);

  const handleFaseConcluida = useCallback(
    async (acertos: number, total: number) => {
      if (!lesson || !profile || salvando) return;
      setSalvando(true);

      const proximaFase = faseIndex + 1;
      const aproveitamento = total > 0 ? acertos / total : 1;
      const ganhoBase = Math.round(aproveitamento * 20);
      const francsGanhos = Math.max(ganhoBase, 5);
      const ehUltima = proximaFase >= lesson.phases.length;

      try {
        await (supabase as any).from("lesson_progress").upsert(
          {
            user_id: profile.id,
            lesson_id: lesson.id,
            phase_index: proximaFase,
            completed: ehUltima,
            completed_at: ehUltima ? new Date().toISOString() : null,
          },
          { onConflict: "user_id,lesson_id" }
        );

        await supabase.rpc("incrementar_francs", {
          aluno_id: profile.id,
          quantidade: francsGanhos,
        });

        await registrarPontosRanking(profile.id, profile.turma_id, francsGanhos);

        await atualizarStreak({
          id: profile.id,
          streak: profile.streak,
          ultimo_acesso: profile.ultimo_acesso,
          protecoes_streak: profile.protecoes_streak,
        });

        // Badges: lesson completion (fires on any phase advance)
        try {
          const { checkLessonBadges, checkStreakBadges } = await import("@/lib/badges");
          await checkStreakBadges(profile.streak ?? 0);
          if (ehUltima) {
            await checkLessonBadges({
              userId: profile.id,
              justCompletedLessonId: lesson.id,
              currentLevel: profile.current_level ?? "A1",
            });
          }
        } catch (e) {
          console.error("badges check failed", e);
        }

        // Check level progression when finishing a lesson
        if (ehUltima) {
          const currentLevel = (profile.current_level ?? "A1") as CefrLevel;
          const lessonsAtLevel = getLessonsByLevel(currentLevel);
          if (lessonsAtLevel.length > 0) {
            const { data: progAtLevel } = await (supabase as any)
              .from("lesson_progress")
              .select("lesson_id, completed")
              .eq("user_id", profile.id)
              .in("lesson_id", lessonsAtLevel.map((l) => l.id));
            const completedIds = new Set(
              ((progAtLevel ?? []) as any[])
                .filter((p) => p.completed)
                .map((p) => p.lesson_id)
            );
            // Include the lesson we just finished
            completedIds.add(lesson.id);
            const allDone = lessonsAtLevel.every((l) => completedIds.has(l.id));
            if (allDone) {
              const { data: newLevel } = await (supabase as any).rpc("subir_nivel_aluno");
              setLevelUp({ from: currentLevel, to: (newLevel as CefrLevel) ?? null });
              await refreshProfile();
            }
          }
        }
      } catch (e) {
        console.error("Erro ao salvar progresso:", e);
      }

      setFrancsAcumulados((f) => f + francsGanhos);
      setTransicao({ francs: francsGanhos, faseNum: proximaFase });

      setTimeout(() => {
        setTransicao(null);
        if (ehUltima) {
          setCenarioConcluido(true);
        } else {
          setFaseIndex((i) => i + 1);
        }
        setSalvando(false);
      }, 2000);
    },
    [lesson, profile, faseIndex, salvando]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-6 max-w-lg space-y-4">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </main>
      </div>
    );
  }

  if (notFound || !lesson) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-10 max-w-md text-center space-y-4">
          <p className="text-sm text-muted-foreground">Lição não encontrada.</p>
          <button
            onClick={() => navigate("/aluno")}
            className="h-11 px-6 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors"
          >
            Voltar
          </button>
        </main>
      </div>
    );
  }

  if (cenarioConcluido) {
    if (levelUp) {
      return (
        <div className="min-h-screen bg-background">
          <Header />
          <main className="container py-10 max-w-md text-center space-y-6">
            <div className="text-6xl">🎊</div>
            {levelUp.to ? (
              <>
                <h1 className="text-2xl font-bold text-foreground">Você subiu de nível!</h1>
                <div className="fluenco-card space-y-2">
                  <p className="text-sm text-muted-foreground">Nível anterior</p>
                  <p className="text-2xl font-bold text-muted-foreground">{levelUp.from}</p>
                  <p className="text-3xl">→</p>
                  <p className="text-sm text-muted-foreground">Novo nível</p>
                  <p className="text-4xl font-extrabold text-accent">{levelUp.to}</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  Novas lições já estão disponíveis para você.
                </p>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold text-foreground">Parabéns! 🏆</h1>
                <p className="text-sm text-muted-foreground">
                  Você concluiu todas as lições do Fluenco — chegou ao nível C2!
                </p>
              </>
            )}
            <button
              onClick={() => navigate("/aluno/licoes")}
              className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors"
            >
              Continuar
            </button>
          </main>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-10 max-w-md text-center space-y-6">
          <div className="text-6xl">🎉</div>
          <h1 className="text-2xl font-bold text-foreground">Cenário concluído!</h1>
          <p className="text-lg font-semibold text-primary">{lesson.title}</p>

          <div className="fluenco-card space-y-3">
            <p className="text-4xl font-bold text-accent">+{francsAcumulados}</p>
            <p className="text-sm text-muted-foreground">Francs ganhos no cenário</p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border-2 border-accent bg-accent/10 px-4 py-2 text-sm font-bold text-accent">
            🏅 {lesson.title} — Completo ✓
          </div>

          <div className="space-y-2">
            {proximoId && (
              <button
                onClick={() => {
                  navigate(`/aluno/licao/${proximoId}`);
                  setCenarioConcluido(false);
                  setFrancsAcumulados(0);
                  setFaseIndex(0);
                }}
                className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors"
              >
                Próximo cenário →
              </button>
            )}
            <button
              onClick={() => navigate("/aluno")}
              className="w-full h-11 rounded-lg bg-muted text-foreground font-semibold text-sm hover:bg-muted/70 transition-colors"
            >
              Voltar ao início
            </button>
          </div>
        </main>
      </div>
    );
  }

  const fase = lesson.phases[faseIndex];
  const progresso = (faseIndex / lesson.phases.length) * 100;

  return (
    <div className="min-h-screen bg-background">
      <Header
        rightContent={
          <button
            onClick={() => navigate("/aluno")}
            className="text-sm text-primary-foreground/80 hover:text-primary-foreground"
          >
            ← Sair
          </button>
        }
      />

      <main className="container py-6 max-w-lg space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-foreground">{lesson.title}</span>
            <span className="text-xs text-muted-foreground">
              Fase {faseIndex + 1}/{lesson.phases.length}
            </span>
          </div>
          <ProgressBar value={progresso} />
        </div>

        <div className="fluenco-card">
          {fase.type === "dialogo" && (
            <FaseDialogo conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
          )}
          {fase.type === "multipla_escolha" && (
            <FaseMultiplaEscolha conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
          )}
          {fase.type === "lacuna" && (
            <FaseLacuna conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
          )}
          {fase.type === "desafio_final" && (
            <FaseDesafioFinal conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
          )}
        </div>
      </main>

      {transicao && (
        <div className="fixed inset-0 z-50 bg-primary flex items-center justify-center animate-in fade-in duration-200">
          <div className="text-center space-y-4">
            <div className="text-7xl animate-in zoom-in duration-500">⭐</div>
            <p className="text-5xl font-extrabold text-accent">+{transicao.francs} Francs</p>
            <p className="text-lg font-semibold text-primary-foreground">
              Fase {transicao.faseNum} concluída!
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentLesson;
