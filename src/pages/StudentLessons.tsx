import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import StudentBottomNav from "@/components/StudentBottomNav";
import ProgressBar from "@/components/ProgressBar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface CenarioCard {
  id: string;
  slug: string;
  titulo: string;
  descricao: string | null;
  totalFases: number;
  ultimaFase: number;
  concluido: boolean;
}

const StudentLessons = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [cenarios, setCenarios] = useState<CenarioCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchData = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(false);
    try {
      const [cenariosRes, progressoRes] = await Promise.all([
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
      if (cenariosRes.error) throw cenariosRes.error;
      if (progressoRes.error) throw progressoRes.error;

      const progMap = new Map((progressoRes.data ?? []).map((p: any) => [p.cenario_id, p]));
      const mapped: CenarioCard[] = (cenariosRes.data ?? []).map((c: any) => {
        const p = progMap.get(c.id);
        return {
          id: c.id,
          slug: c.slug,
          titulo: c.titulo,
          descricao: c.descricao,
          totalFases: c.fases?.length ?? 0,
          ultimaFase: p?.ultima_fase_concluida ?? 0,
          concluido: p?.concluido ?? false,
        };
      });
      setCenarios(mapped);
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />
      <main className="container py-6 max-w-2xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Lições situacionais</h1>
          <p className="text-sm text-muted-foreground">
            Aprenda francês em cenários do dia a dia.
          </p>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
          </div>
        ) : error ? (
          <div className="fluenco-card text-center space-y-2">
            <p className="text-sm text-muted-foreground">Erro ao carregar.</p>
            <button onClick={fetchData} className="text-xs font-semibold text-accent hover:underline">
              Tentar novamente
            </button>
          </div>
        ) : cenarios.length === 0 ? (
          <div className="fluenco-card text-center py-6">
            <p className="text-sm text-muted-foreground">Nenhum cenário disponível ainda.</p>
          </div>
        ) : (
          <div className="space-y-3">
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
      </main>
      <StudentBottomNav />
    </div>
  );
};

export default StudentLessons;
