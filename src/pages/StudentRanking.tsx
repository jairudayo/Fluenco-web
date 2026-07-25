import { useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import StudentBottomNav from "@/components/StudentBottomNav";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPeriodoSemana, getSemanaInicio, molduraClasses } from "@/lib/ranking-utils";
import { checkRankingBadges } from "@/lib/badges";

interface RankItem {
  id: string;
  aluno_id: string;
  pontos: number;
  posicao: number | null;
  profiles: {
    nome: string;
    avatar_equipado: string;
    moldura_equipada: string;
  } | null;
}

const semanaAtual = () => getSemanaInicio();
const semanaAnterior = () => {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return getSemanaInicio(d);
};

const StudentRanking = () => {
  const { profile } = useAuth();
  const [ranking, setRanking] = useState<RankItem[]>([]);
  const [posAnteriores, setPosAnteriores] = useState<Map<string, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchRanking = useCallback(async () => {
    if (!profile?.turma_id) return;
    setLoading(true);
    setError(false);
    try {
      const semana = semanaAtual();
      const semanaAnt = semanaAnterior();

      const [atualRes, antRes] = await Promise.all([
        supabase
          .from("ranking_semanal")
          .select("id, aluno_id, pontos, posicao, profiles!inner(nome, avatar_equipado, moldura_equipada)")
          .eq("turma_id", profile.turma_id)
          .eq("semana_inicio", semana)
          .order("pontos", { ascending: false }),
        supabase
          .from("ranking_semanal")
          .select("aluno_id, posicao")
          .eq("turma_id", profile.turma_id)
          .eq("semana_inicio", semanaAnt),
      ]);

      if (atualRes.error) throw atualRes.error;
      if (antRes.error) throw antRes.error;

      setRanking((atualRes.data as any) ?? []);
      const map = new Map<string, number>();
      (antRes.data ?? []).forEach((r: any) => {
        if (r.posicao) map.set(r.aluno_id, r.posicao);
      });
      setPosAnteriores(map);
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [profile?.turma_id]);

  useEffect(() => {
    fetchRanking();
  }, [fetchRanking]);

  useEffect(() => {
    if (profile?.id) checkRankingBadges(profile.id);
  }, [profile?.id]);

  const semana = semanaAtual();
  const periodo = formatPeriodoSemana(semana);
  const top3 = ranking.slice(0, 3);
  const restante = ranking.slice(3);
  const meNoRanking = ranking.some((r) => r.aluno_id === profile?.id);

  const variacao = (alunoId: string, posAtual: number | null): "up" | "down" | "same" | null => {
    if (!posAtual) return null;
    const ant = posAnteriores.get(alunoId);
    if (!ant) return null;
    if (posAtual < ant) return "up";
    if (posAtual > ant) return "down";
    return "same";
  };

  const renderVariacao = (v: "up" | "down" | "same" | null) => {
    if (!v) return null;
    if (v === "up") return <span className="text-success text-xs font-bold">↑</span>;
    if (v === "down") return <span className="text-destructive text-xs font-bold">↓</span>;
    return <span className="text-muted-foreground text-xs">—</span>;
  };

  const getInitials = (nome: string) =>
    nome.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />
      <main className="container py-6 max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Ranking da semana</h1>
          <p className="text-sm text-muted-foreground capitalize">{periodo}</p>
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : error ? (
          <div className="fluenco-card text-center space-y-3">
            <p className="text-sm text-muted-foreground">Não foi possível carregar o ranking.</p>
            <button onClick={fetchRanking} className="text-xs font-semibold text-accent hover:underline">
              Tentar novamente
            </button>
          </div>
        ) : ranking.length === 0 ? (
          <div className="fluenco-card text-center py-10 space-y-2">
            <div className="text-4xl">🏆</div>
            <p className="text-sm text-muted-foreground">
              Ninguém pontuou nesta semana ainda. Seja o primeiro!
            </p>
          </div>
        ) : (
          <>
            {/* Pódio */}
            <div className="fluenco-card bg-gradient-to-b from-primary/5 to-card">
              <div className="flex items-end justify-around gap-2 pt-4">
                {/* 2º */}
                {top3[1] ? (
                  <PodiumItem item={top3[1]} place={2} isMe={top3[1].aluno_id === profile?.id} variacao={variacao(top3[1].aluno_id, top3[1].posicao)} renderVar={renderVariacao} getInitials={getInitials} />
                ) : <div className="flex-1" />}
                {/* 1º */}
                {top3[0] ? (
                  <PodiumItem item={top3[0]} place={1} isMe={top3[0].aluno_id === profile?.id} variacao={variacao(top3[0].aluno_id, top3[0].posicao)} renderVar={renderVariacao} getInitials={getInitials} />
                ) : <div className="flex-1" />}
                {/* 3º */}
                {top3[2] ? (
                  <PodiumItem item={top3[2]} place={3} isMe={top3[2].aluno_id === profile?.id} variacao={variacao(top3[2].aluno_id, top3[2].posicao)} renderVar={renderVariacao} getInitials={getInitials} />
                ) : <div className="flex-1" />}
              </div>
            </div>

            {/* Lista */}
            {restante.length > 0 && (
              <div className="fluenco-card divide-y divide-border">
                {restante.map((r, idx) => {
                  const isMe = r.aluno_id === profile?.id;
                  const pos = r.posicao ?? idx + 4;
                  const v = variacao(r.aluno_id, r.posicao);
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center gap-3 py-3 first:pt-0 last:pb-0 ${
                        isMe ? "bg-primary/5 -mx-4 px-4 rounded-lg border border-primary/20" : ""
                      }`}
                    >
                      <span className="w-6 text-center font-bold text-sm text-muted-foreground">
                        {pos}º
                      </span>
                      <div
                        className={`h-9 w-9 rounded-full bg-muted text-base flex items-center justify-center ${molduraClasses(
                          r.profiles?.moldura_equipada
                        )}`}
                      >
                        {r.profiles?.avatar_equipado || getInitials(r.profiles?.nome ?? "?")}
                      </div>
                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        <span className={`text-sm truncate ${isMe ? "font-bold" : "font-medium"} text-foreground`}>
                          {r.profiles?.nome} {isMe && "(você)"}
                        </span>
                        {renderVariacao(v)}
                      </div>
                      <span className="text-sm font-semibold text-primary">{r.pontos} pts</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Aluno sem pontos */}
            {!meNoRanking && profile && (
              <div className="fluenco-card border-2 border-primary/30 bg-primary/5 space-y-1">
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center font-bold text-sm text-muted-foreground">—</span>
                  <div className={`h-9 w-9 rounded-full bg-muted text-base flex items-center justify-center ${molduraClasses(profile.moldura_equipada)}`}>
                    {profile.avatar_equipado || getInitials(profile.nome)}
                  </div>
                  <span className="flex-1 text-sm font-bold text-foreground">{profile.nome} (você)</span>
                  <span className="text-sm font-semibold text-primary">0 pts</span>
                </div>
                <p className="text-xs text-muted-foreground pl-9">
                  Complete lições e atividades para pontuar!
                </p>
              </div>
            )}
          </>
        )}
      </main>
      <StudentBottomNav />
    </div>
  );
};

const PodiumItem = ({
  item,
  place,
  isMe,
  variacao,
  renderVar,
  getInitials,
}: {
  item: RankItem;
  place: 1 | 2 | 3;
  isMe: boolean;
  variacao: "up" | "down" | "same" | null;
  renderVar: (v: "up" | "down" | "same" | null) => JSX.Element | null;
  getInitials: (n: string) => string;
}) => {
  const sizeAvatar = place === 1 ? "h-20 w-20 text-3xl" : "h-16 w-16 text-2xl";
  const heightCol = place === 1 ? "h-24" : place === 2 ? "h-16" : "h-12";
  const bgCol = place === 1 ? "bg-accent" : place === 2 ? "bg-primary/40" : "bg-primary/25";
  const medal = place === 1 ? "🥇" : place === 2 ? "🥈" : "🥉";
  return (
    <div className="flex-1 flex flex-col items-center gap-2 max-w-[33%]">
      <div className="text-2xl">{medal}</div>
      <div
        className={`${sizeAvatar} rounded-full bg-card flex items-center justify-center ${molduraClasses(
          item.profiles?.moldura_equipada
        )}`}
      >
        {item.profiles?.avatar_equipado || getInitials(item.profiles?.nome ?? "?")}
      </div>
      <div className="flex items-center gap-1">
        <p className={`text-xs font-semibold truncate max-w-[80px] ${isMe ? "text-primary" : "text-foreground"}`}>
          {item.profiles?.nome ?? "?"}
        </p>
        {renderVar(variacao)}
      </div>
      <p className="text-xs font-bold text-primary">{item.pontos} pts</p>
      <div className={`w-full ${heightCol} ${bgCol} rounded-t-lg flex items-start justify-center pt-1`}>
        <span className="text-xs font-bold text-primary-foreground">{place}º</span>
      </div>
    </div>
  );
};

export default StudentRanking;
