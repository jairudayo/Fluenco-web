import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import StudentBottomNav from "@/components/StudentBottomNav";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { molduraClasses, getSemanaInicio } from "@/lib/ranking-utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format } from "date-fns";
import { lessons, getLessonById } from "@/data/lessons";

interface Entrega {
  id: string;
  pontuacao_total: number | null;
  entregue_em: string | null;
  status: string;
  atividades: { titulo: string; prazo: string } | null;
}

interface Progresso {
  lesson_id: string;
  phase_index: number;
  completed: boolean;
  titulo: string;
  totalFases: number;
}

interface Badge {
  id: string;
  icone: string;
  nome: string;
  descricao: string;
  desbloqueado: boolean;
}

const StudentProfile = () => {
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();
  const [loading, setLoading] = useState(true);
  const [historico, setHistorico] = useState<Entrega[]>([]);
  const [progresso, setProgresso] = useState<Progresso[]>([]);
  const [rankingPos, setRankingPos] = useState<number | null>(null);
  const [turmaNome, setTurmaNome] = useState<string>("");
  const [verTodas, setVerTodas] = useState(false);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const semana = getSemanaInicio();
      const [histRes, progRes, rankRes, turmaRes] = await Promise.all([
        supabase
          .from("entregas")
          .select("id, pontuacao_total, entregue_em, status, atividades(titulo, prazo)")
          .eq("aluno_id", profile.id)
          .order("entregue_em", { ascending: false }),
        (supabase as any)
          .from("lesson_progress")
          .select("lesson_id, phase_index, completed")
          .eq("user_id", profile.id),
        supabase
          .from("ranking_semanal")
          .select("posicao, pontos")
          .eq("aluno_id", profile.id)
          .eq("semana_inicio", semana)
          .maybeSingle(),
        profile.turma_id
          ? supabase.from("turmas").select("nome").eq("id", profile.turma_id).maybeSingle()
          : Promise.resolve({ data: null, error: null } as any),
      ]);

      const progComTotal: Progresso[] = ((progRes.data || []) as any[])
        .map((p) => {
          const lesson = getLessonById(p.lesson_id);
          if (!lesson) return null;
          return {
            lesson_id: p.lesson_id,
            phase_index: p.phase_index,
            completed: p.completed,
            titulo: lesson.title,
            totalFases: lesson.phases.length,
          };
        })
        .filter((p): p is Progresso => p !== null);

      setHistorico((histRes.data || []) as any);
      setProgresso(progComTotal);
      setRankingPos(rankRes.data?.posicao ?? null);
      setTurmaNome(turmaRes?.data?.nome ?? "");
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const initials = profile?.nome
    ? profile.nome.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()
    : "?";

  const badges: Badge[] = [
    {
      id: "primeira_licao",
      icone: "🎯",
      nome: "Primeira lição",
      descricao: "Complete sua primeira fase de lição.",
      desbloqueado: progresso.some((p) => p.phase_index > 0),
    },
    {
      id: "streak_7",
      icone: "🔥",
      nome: "7 dias seguidos",
      descricao: "Mantenha o streak por 7 dias.",
      desbloqueado: (profile?.streak ?? 0) >= 7,
    },
    {
      id: "streak_30",
      icone: "⚡",
      nome: "30 dias seguidos",
      descricao: "Mantenha o streak por 30 dias.",
      desbloqueado: (profile?.streak ?? 0) >= 30,
    },
    {
      id: "primeiro_cenario",
      icone: "🗺️",
      nome: "Explorador",
      descricao: "Complete seu primeiro cenário.",
      desbloqueado: progresso.some((p) => p.completed),
    },
    {
      id: "todos_cenarios",
      icone: "🌟",
      nome: "Poliglota",
      descricao: "Complete todos os cenários disponíveis.",
      desbloqueado:
        lessons.length > 0 &&
        lessons.every((l) => progresso.find((p) => p.lesson_id === l.id)?.completed),
    },
    {
      id: "primeira_atividade",
      icone: "📝",
      nome: "Dedicado",
      descricao: "Entregue sua primeira atividade.",
      desbloqueado: historico.some((h) => h.entregue_em),
    },
    {
      id: "nota_perfeita",
      icone: "💯",
      nome: "Perfeito",
      descricao: "Tire pontuação máxima em uma atividade.",
      desbloqueado: historico.some((h) => (h.pontuacao_total ?? 0) >= 100),
    },
    {
      id: "top1_semana",
      icone: "👑",
      nome: "Rei da semana",
      descricao: "Fique em 1º no ranking semanal.",
      desbloqueado: rankingPos === 1,
    },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const historicoExibido = verTodas ? historico : historico.slice(0, 5);

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header
        rightContent={
          <button
            onClick={handleLogout}
            className="text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors"
          >
            Sair
          </button>
        }
      />
      <main className="container py-6 space-y-6 max-w-2xl">
        {/* Identidade */}
        <section className="fluenco-card flex flex-col sm:flex-row items-center gap-4">
          <div
            className={`h-20 w-20 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-3xl ${molduraClasses(
              profile?.moldura_equipada
            )}`}
          >
            {profile?.avatar_equipado || initials}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-xl font-bold text-foreground">{profile?.nome}</h1>
            {turmaNome && (
              <span className="inline-block mt-1 rounded-full bg-primary/10 text-primary text-xs font-semibold px-2.5 py-0.5">
                {turmaNome}
              </span>
            )}
          </div>
        </section>

        {/* Estatísticas rápidas */}
        <section className="grid grid-cols-3 gap-2">
          <div className="fluenco-card text-center">
            <p className="text-2xl">🔥</p>
            <p className="text-lg font-bold text-foreground">{profile?.streak ?? 0}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Dias</p>
          </div>
          <div className="fluenco-card text-center">
            <p className="text-2xl">💰</p>
            <p className="text-lg font-bold text-foreground">{profile?.francs ?? 0}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Francs</p>
          </div>
          <div className="fluenco-card text-center">
            <p className="text-2xl">🏆</p>
            <p className="text-lg font-bold text-foreground">
              {rankingPos ? `#${rankingPos}` : "-"}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Ranking</p>
          </div>
        </section>

        {/* Conquistas */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">Conquistas</h2>
          <TooltipProvider delayDuration={150}>
            <div className="grid grid-cols-4 gap-3">
              {badges.map((b) => (
                <Tooltip key={b.id}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className={`fluenco-card aspect-square flex flex-col items-center justify-center p-2 transition-all ${
                        b.desbloqueado
                          ? "bg-card hover:scale-105"
                          : "grayscale opacity-40 hover:opacity-60"
                      }`}
                    >
                      <span className="text-2xl sm:text-3xl">{b.icone}</span>
                      <span className="text-[9px] font-semibold text-foreground mt-1 text-center leading-tight">
                        {b.nome}
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-[200px] text-xs">
                    <p className="font-semibold">{b.nome}</p>
                    <p className="text-muted-foreground">{b.descricao}</p>
                    {!b.desbloqueado && (
                      <p className="text-[10px] mt-1 text-accent">🔒 Ainda não desbloqueado</p>
                    )}
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </TooltipProvider>
        </section>

        {/* Progresso cenários */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">Progresso nos cenários</h2>
          {loading ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : progresso.length === 0 ? (
            <div className="fluenco-card text-center py-6">
              <p className="text-sm text-muted-foreground">
                Comece um cenário para ver seu progresso aqui.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {progresso.map((p) => {
                const pct =
                  p.totalFases && p.totalFases > 0
                    ? (p.phase_index / p.totalFases) * 100
                    : 0;
                return (
                  <Link
                    key={p.lesson_id}
                    to={`/aluno/licao/${p.lesson_id}`}
                    className="fluenco-card block hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <p className="font-semibold text-sm text-foreground">
                        🗺️ {p.titulo}
                      </p>
                      {p.completed && (
                        <span className="rounded-full bg-success/15 text-success text-[10px] font-bold px-2 py-0.5">
                          Concluído ✓
                        </span>
                      )}
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground text-right mt-1">
                      Fase {p.phase_index} de {p.totalFases}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Histórico */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-foreground">Histórico de atividades</h2>
          {loading ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : historico.length === 0 ? (
            <div className="fluenco-card text-center py-6">
              <p className="text-sm text-muted-foreground">
                Você ainda não entregou nenhuma atividade.
              </p>
            </div>
          ) : (
            <>
              <div className="fluenco-card divide-y divide-border">
                {historicoExibido.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm text-foreground truncate">
                        {h.atividades?.titulo ?? "Atividade"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {h.entregue_em
                          ? format(new Date(h.entregue_em), "dd/MM/yyyy")
                          : "Em andamento"}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {h.pontuacao_total !== null ? (
                        <span className="text-sm font-bold text-primary">
                          {h.pontuacao_total} pts
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Aguardando</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {historico.length > 5 && (
                <button
                  onClick={() => setVerTodas((v) => !v)}
                  className="w-full text-xs font-semibold text-primary hover:underline py-2"
                >
                  {verTodas ? "Mostrar menos" : `Ver todas (${historico.length})`}
                </button>
              )}
            </>
          )}
        </section>
      </main>
      <StudentBottomNav />
    </div>
  );
};

export default StudentProfile;
