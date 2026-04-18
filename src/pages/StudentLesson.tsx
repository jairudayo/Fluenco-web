import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { atualizarStreak } from "@/lib/licao-utils";
import { registrarPontosRanking } from "@/lib/ranking-utils";
import FaseDialogo from "@/components/licao/FaseDialogo";
import FaseMultiplaEscolha from "@/components/licao/FaseMultiplaEscolha";
import FaseLacuna from "@/components/licao/FaseLacuna";
import FaseDesafioFinal from "@/components/licao/FaseDesafioFinal";

interface Fase {
  id: string;
  cenario_id: string;
  ordem: number;
  tipo: string;
  conteudo: any;
}

interface Cenario {
  id: string;
  slug: string;
  titulo: string;
  descricao: string | null;
  ordem: number;
  fases: Fase[];
}

const StudentLesson = () => {
  const { id: slug } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [cenario, setCenario] = useState<Cenario | null>(null);
  const [proximoSlug, setProximoSlug] = useState<string | null>(null);
  const [faseIndex, setFaseIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [transicao, setTransicao] = useState<{ francs: number; faseNum: number } | null>(null);
  const [francsAcumulados, setFrancsAcumulados] = useState(0);
  const [cenarioConcluido, setCenarioConcluido] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const fetchCenario = useCallback(async () => {
    if (!slug || !profile) return;
    setLoading(true);
    setError(false);
    try {
      const { data, error: err } = await supabase
        .from("cenarios")
        .select("*, fases(*)")
        .eq("slug", slug)
        .single();
      if (err) throw err;

      const fases = ((data as any).fases || []).sort((a: Fase, b: Fase) => a.ordem - b.ordem);
      const cen: Cenario = { ...(data as any), fases };
      setCenario(cen);

      // Buscar progresso para começar do ponto correto
      const { data: prog } = await supabase
        .from("progresso_aluno")
        .select("*")
        .eq("aluno_id", profile.id)
        .eq("cenario_id", cen.id)
        .maybeSingle();

      const ultima = prog?.ultima_fase_concluida ?? 0;
      // Se já concluiu tudo, começa do início (revisão)
      const inicial = ultima >= fases.length ? 0 : ultima;
      setFaseIndex(inicial);

      // Buscar próximo cenário
      const { data: prox } = await supabase
        .from("cenarios")
        .select("slug")
        .eq("ativo", true)
        .gt("ordem", cen.ordem)
        .order("ordem")
        .limit(1)
        .maybeSingle();
      setProximoSlug(prox?.slug ?? null);
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [slug, profile]);

  useEffect(() => {
    fetchCenario();
  }, [fetchCenario]);

  // Avisar antes de sair no meio da lição
  useEffect(() => {
    if (cenarioConcluido || !cenario) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [cenarioConcluido, cenario]);

  const handleFaseConcluida = useCallback(
    async (acertos: number, total: number) => {
      if (!cenario || !profile || salvando) return;
      setSalvando(true);

      const fase = cenario.fases[faseIndex];
      const aproveitamento = total > 0 ? acertos / total : 1;
      const ganhoBase = Math.round(aproveitamento * 20);
      const francsGanhos = Math.max(ganhoBase, 5);
      const ehUltima = faseIndex + 1 >= cenario.fases.length;

      try {
        await supabase.from("progresso_aluno").upsert(
          {
            aluno_id: profile.id,
            cenario_id: cenario.id,
            ultima_fase_concluida: fase.ordem,
            concluido: ehUltima,
            atualizado_em: new Date().toISOString(),
          },
          { onConflict: "aluno_id,cenario_id" }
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
      } catch (e) {
        console.error("Erro ao salvar progresso:", e);
      }

      setFrancsAcumulados((f) => f + francsGanhos);
      setTransicao({ francs: francsGanhos, faseNum: fase.ordem });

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
    [cenario, profile, faseIndex, salvando]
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

  if (error || !cenario) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-10 max-w-md text-center space-y-4">
          <p className="text-sm text-muted-foreground">Não foi possível carregar a lição.</p>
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

  // Tela de conclusão do cenário
  if (cenarioConcluido) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-10 max-w-md text-center space-y-6">
          <div className="text-6xl">🎉</div>
          <h1 className="text-2xl font-bold text-foreground">Cenário concluído!</h1>
          <p className="text-lg font-semibold text-primary">{cenario.titulo}</p>

          <div className="fluenco-card space-y-3">
            <p className="text-4xl font-bold text-accent">+{francsAcumulados}</p>
            <p className="text-sm text-muted-foreground">Francs ganhos no cenário</p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border-2 border-accent bg-accent/10 px-4 py-2 text-sm font-bold text-accent">
            🏅 {cenario.titulo} — Completo ✓
          </div>

          <div className="space-y-2">
            {proximoSlug && (
              <button
                onClick={() => {
                  navigate(`/aluno/licao/${proximoSlug}`);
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

  const fase = cenario.fases[faseIndex];
  const progresso = (faseIndex / cenario.fases.length) * 100;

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
            <span className="font-semibold text-foreground">{cenario.titulo}</span>
            <span className="text-xs text-muted-foreground">
              Fase {faseIndex + 1}/{cenario.fases.length}
            </span>
          </div>
          <ProgressBar value={progresso} />
        </div>

        <div className="fluenco-card">
          {fase.tipo === "dialogo" && (
            <FaseDialogo conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
          )}
          {fase.tipo === "multipla_escolha" && (
            <FaseMultiplaEscolha conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
          )}
          {fase.tipo === "lacuna" && (
            <FaseLacuna conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
          )}
          {fase.tipo === "desafio_final" && (
            <FaseDesafioFinal conteudo={fase.conteudo} onConcluido={handleFaseConcluida} />
          )}
        </div>
      </main>

      {/* Tela de transição entre fases */}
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
