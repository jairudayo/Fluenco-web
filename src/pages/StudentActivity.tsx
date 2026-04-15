import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Header from "@/components/Header";
import ProgressBar from "@/components/ProgressBar";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";

/* ─── Types ─── */
interface Alternativa {
  id: string;
  texto: string;
  correta: boolean;
}

interface GabaritoLacuna {
  id: string;
  resposta_correta: string;
  aceitar_sem_acento: boolean;
}

interface Questao {
  id: string;
  tipo: string;
  enunciado: string;
  ordem: number;
  pontos: number;
  alternativas: Alternativa[];
  gabaritos_lacuna: GabaritoLacuna[];
}

interface Atividade {
  id: string;
  titulo: string;
  prazo: string;
  turmas: { nome: string } | null;
  questoes: Questao[];
}

interface Resposta {
  questao_id: string;
  resposta_texto: string | null;
  correta: boolean | null;
  pontos_obtidos: number;
}

interface Entrega {
  id: string;
  pontuacao_total: number | null;
  status: string;
  respostas: Resposta[];
}

/* ─── Helpers ─── */
function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function verificarResposta(q: Questao, resposta: string | undefined): boolean {
  if (!resposta) return false;
  if (q.tipo === "multipla_escolha") {
    const alt = q.alternativas.find((a) => a.id === resposta);
    return alt?.correta === true;
  }
  if (q.tipo === "lacuna") {
    const gab = q.gabaritos_lacuna[0];
    if (!gab) return false;
    const correta = gab.aceitar_sem_acento
      ? normalize(gab.resposta_correta)
      : gab.resposta_correta.toLowerCase().trim();
    const aluno = gab.aceitar_sem_acento ? normalize(resposta) : resposta.toLowerCase().trim();
    return correta === aluno;
  }
  return false;
}

function getRespostaCorreta(q: Questao): string {
  if (q.tipo === "multipla_escolha") {
    return q.alternativas.find((a) => a.correta)?.texto ?? "";
  }
  if (q.tipo === "lacuna") {
    return q.gabaritos_lacuna[0]?.resposta_correta ?? "";
  }
  return "";
}

/* ─── Component ─── */
const StudentActivity = () => {
  const { id: atividadeId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [atividade, setAtividade] = useState<Atividade | null>(null);
  const [shuffledAlts, setShuffledAlts] = useState<Record<string, Alternativa[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // Answer flow
  const [questaoAtual, setQuestaoAtual] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [confirmadas, setConfirmadas] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  // Result
  const [resultado, setResultado] = useState<{
    pontuacao: number;
    maxPontos: number;
    francsGanhos: number;
    respostas: Resposta[];
  } | null>(null);

  /* ─── Fetch ─── */
  const fetchAtividade = useCallback(async () => {
    if (!atividadeId || !profile) return;
    setLoading(true);
    setError(false);

    try {
      // Check existing delivery
      const { data: entregaExistente } = await supabase
        .from("entregas")
        .select("*, respostas(*)")
        .eq("atividade_id", atividadeId)
        .eq("aluno_id", profile.id)
        .maybeSingle();

      if (entregaExistente && (entregaExistente.status === "entregue" || entregaExistente.status === "corrigida")) {
        // Load activity for display
        const { data: atv, error: atvErr } = await supabase
          .from("atividades")
          .select("*, turmas(nome), questoes(*, alternativas(*), gabaritos_lacuna(*))")
          .eq("id", atividadeId)
          .single();
        if (atvErr) throw atvErr;
        const sorted = { ...atv, questoes: [...(atv as any).questoes].sort((a: any, b: any) => a.ordem - b.ordem) } as Atividade;
        setAtividade(sorted);

        const maxPts = sorted.questoes.reduce((s, q) => s + q.pontos, 0);
        setResultado({
          pontuacao: entregaExistente.pontuacao_total ?? 0,
          maxPontos: maxPts,
          francsGanhos: entregaExistente.pontuacao_total ?? 0,
          respostas: (entregaExistente as any).respostas ?? [],
        });
        setLoading(false);
        return;
      }

      // Load activity
      const { data: atv, error: atvErr } = await supabase
        .from("atividades")
        .select("*, turmas(nome), questoes(*, alternativas(*), gabaritos_lacuna(*))")
        .eq("id", atividadeId)
        .single();

      if (atvErr) throw atvErr;

      const sorted = { ...atv, questoes: [...(atv as any).questoes].sort((a: any, b: any) => a.ordem - b.ordem) } as Atividade;
      setAtividade(sorted);

      // Shuffle alternatives
      const shuffled: Record<string, Alternativa[]> = {};
      sorted.questoes.forEach((q) => {
        if (q.tipo === "multipla_escolha") {
          shuffled[q.id] = shuffleArray(q.alternativas);
        }
      });
      setShuffledAlts(shuffled);
    } catch (err) {
      console.error(err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [atividadeId, profile]);

  useEffect(() => {
    fetchAtividade();
  }, [fetchAtividade]);

  // Prevent accidental back
  useEffect(() => {
    if (resultado || !atividade) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [resultado, atividade]);

  /* ─── Handlers ─── */
  const questoes = atividade?.questoes ?? [];
  const questao = questoes[questaoAtual];
  const progress = questoes.length > 0 ? ((questaoAtual + (confirmadas[questao?.id] ? 1 : 0)) / questoes.length) * 100 : 0;

  const handleConfirmar = () => {
    if (!questao) return;
    setConfirmadas((p) => ({ ...p, [questao.id]: true }));
  };

  const handleProxima = async () => {
    if (questaoAtual < questoes.length - 1) {
      setQuestaoAtual((p) => p + 1);
    } else {
      // Last question – submit
      await handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (!atividade || !profile || submitting) return;
    setSubmitting(true);

    try {
      // Calculate score
      const pontuacaoTotal = atividade.questoes.reduce((acc, q) => {
        if (q.tipo === "aberta") return acc;
        return acc + (verificarResposta(q, respostas[q.id]) ? q.pontos : 0);
      }, 0);

      const maxPontos = atividade.questoes.reduce((s, q) => s + q.pontos, 0);

      // Step 1: create entrega
      const { data: entrega, error: errEnt } = await supabase
        .from("entregas")
        .insert({
          atividade_id: atividade.id,
          aluno_id: profile.id,
          status: "entregue",
          pontuacao_total: pontuacaoTotal,
          entregue_em: new Date().toISOString(),
        })
        .select()
        .single();

      if (errEnt) throw errEnt;

      // Step 2: save respostas
      const respostasParaInserir = atividade.questoes.map((q) => ({
        entrega_id: entrega.id,
        questao_id: q.id,
        resposta_texto: respostas[q.id] || "",
        correta: q.tipo !== "aberta" ? verificarResposta(q, respostas[q.id]) : null,
        pontos_obtidos: q.tipo !== "aberta" && verificarResposta(q, respostas[q.id]) ? q.pontos : 0,
      }));

      const { error: errResp } = await supabase.from("respostas").insert(respostasParaInserir);
      if (errResp) throw errResp;

      // Step 3: update francs
      await supabase
        .from("profiles")
        .update({ francs: (profile.francs ?? 0) + pontuacaoTotal })
        .eq("id", profile.id);

      // Step 4: update streak
      const hoje = new Date().toISOString().split("T")[0];
      const ultimoAcesso = profile.ultimo_acesso;

      if (ultimoAcesso !== hoje) {
        const ontem = new Date(Date.now() - 86400000).toISOString().split("T")[0];
        const novoStreak = ultimoAcesso === ontem ? (profile.streak ?? 0) + 1 : 1;
        await supabase
          .from("profiles")
          .update({ streak: novoStreak, ultimo_acesso: hoje })
          .eq("id", profile.id);
      }

      setResultado({
        pontuacao: pontuacaoTotal,
        maxPontos,
        francsGanhos: pontuacaoTotal,
        respostas: respostasParaInserir.map((r) => ({
          questao_id: r.questao_id,
          resposta_texto: r.resposta_texto,
          correta: r.correta,
          pontos_obtidos: r.pontos_obtidos,
        })),
      });

      toast({ title: "Atividade entregue com sucesso!" });
    } catch (err) {
      console.error(err);
      toast({ title: "Erro ao salvar", description: "Não foi possível salvar a atividade. Tente novamente.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  /* ─── Loading / Error ─── */
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-6 max-w-lg space-y-4">
          <Skeleton className="h-4 w-48 rounded" />
          <Skeleton className="h-3 w-full rounded" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </main>
      </div>
    );
  }

  if (error || !atividade) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-10 max-w-md text-center space-y-4">
          <p className="text-muted-foreground text-sm">Não foi possível carregar a atividade.</p>
          <button onClick={fetchAtividade} className="rounded-lg bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover transition-colors">
            Tentar novamente
          </button>
        </main>
      </div>
    );
  }

  /* ─── Result Screen ─── */
  if (resultado) {
    const pct = resultado.maxPontos > 0 ? Math.round((resultado.pontuacao / resultado.maxPontos) * 100) : 0;
    const acertos = resultado.respostas.filter((r) => r.correta === true).length;
    const erros = resultado.respostas.filter((r) => r.correta === false).length;
    const pendentes = resultado.respostas.filter((r) => r.correta === null).length;

    let mensagem = "";
    let emoji = "";
    if (pct === 100) { mensagem = "Incrível! Você gabaritou!"; emoji = "🏆"; }
    else if (pct >= 70) { mensagem = "Muito bem! Você foi ótimo!"; emoji = "🎉"; }
    else if (pct >= 50) { mensagem = "Bom trabalho! Continue praticando!"; emoji = "💪"; }
    else { mensagem = "Não desanime! Revise o conteúdo e tente as lições!"; emoji = "📚"; }

    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-8 max-w-lg space-y-6">
          <div className="text-center space-y-2">
            <div className="text-5xl">{emoji}</div>
            <h1 className="text-2xl font-bold text-foreground">Resultado</h1>
            <p className="text-4xl font-bold text-primary">{resultado.pontuacao} / {resultado.maxPontos}</p>
            <p className="text-sm text-muted-foreground">{pct}% de aproveitamento</p>
            <p className="text-sm font-medium text-foreground">{mensagem}</p>
            <p className="text-xs text-accent font-semibold">+{resultado.francsGanhos} Francs ganhos {emoji}</p>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="fluenco-card text-center py-3">
              <p className="text-2xl font-bold text-success">{acertos}</p>
              <p className="text-xs text-muted-foreground">Acertos</p>
            </div>
            <div className="fluenco-card text-center py-3">
              <p className="text-2xl font-bold text-destructive">{erros}</p>
              <p className="text-xs text-muted-foreground">Erros</p>
            </div>
            <div className="fluenco-card text-center py-3">
              <p className="text-2xl font-bold text-primary">{pendentes}</p>
              <p className="text-xs text-muted-foreground">Aguardando</p>
            </div>
          </div>

          {/* Question review */}
          <div className="space-y-2">
            {atividade.questoes.map((q, i) => {
              const r = resultado.respostas.find((r) => r.questao_id === q.id);
              const icon = r?.correta === true ? "✓" : r?.correta === false ? "✗" : "🕐";
              const colorClass = r?.correta === true ? "text-success border-success/30 bg-success/5" : r?.correta === false ? "text-destructive border-destructive/30 bg-destructive/5" : "text-primary border-primary/30 bg-primary/5";

              return (
                <div key={q.id} className={`fluenco-card border ${colorClass}`}>
                  <div className="flex items-start gap-2">
                    <span className="text-lg font-bold mt-0.5">{icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-muted-foreground font-medium">Questão {i + 1}</p>
                      <p className="text-sm font-medium text-foreground">{q.enunciado}</p>
                      {r?.correta === false && (
                        <p className="text-xs text-success mt-1">Resposta correta: {getRespostaCorreta(q)}</p>
                      )}
                      {r?.correta === null && (
                        <p className="text-xs text-primary mt-1">Sua professora irá corrigir em breve.</p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => navigate("/aluno")}
            className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors"
          >
            Voltar ao início
          </button>
        </main>
      </div>
    );
  }

  /* ─── Question Flow ─── */
  const isConfirmada = confirmadas[questao.id] === true;
  const respostaAtual = respostas[questao.id];
  const alts = shuffledAlts[questao.id] ?? questao.alternativas;

  // For lacuna: parse enunciado to extract the bracket content
  const lacunaMatch = questao.tipo === "lacuna" ? questao.enunciado.match(/\[([^\]]+)\]/) : null;
  const enunciadoLacuna = questao.tipo === "lacuna" ? questao.enunciado.replace(/\[[^\]]+\]/, "___") : questao.enunciado;

  return (
    <div className="min-h-screen bg-background">
      <Header
        rightContent={
          <button onClick={() => { if (window.confirm("Você tem alterações não salvas. Deseja sair?")) navigate("/aluno"); }} className="text-sm text-primary-foreground/80 hover:text-primary-foreground">
            ← Voltar
          </button>
        }
      />
      <main className="container py-6 max-w-lg space-y-6">
        {/* Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Questão {questaoAtual + 1} de {questoes.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <ProgressBar value={progress} />
        </div>

        {/* Question card */}
        <div className="fluenco-card space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
              {questao.tipo === "multipla_escolha" ? "Múltipla escolha" : questao.tipo === "lacuna" ? "Preencher lacuna" : "Resposta aberta"}
            </span>
            <span className="text-xs text-muted-foreground">{questao.pontos} pts</span>
          </div>

          <p className="font-medium text-foreground">
            {questao.tipo === "lacuna" ? enunciadoLacuna : questao.enunciado}
          </p>

          {/* Multiple choice */}
          {questao.tipo === "multipla_escolha" && (
            <div className="space-y-2">
              {alts.map((alt) => {
                let cls = "border-border hover:border-primary/30";
                if (isConfirmada) {
                  if (alt.correta) cls = "border-success bg-success/10 text-success";
                  else if (alt.id === respostaAtual && !alt.correta) cls = "border-destructive bg-destructive/10 text-destructive";
                  else cls = "border-border opacity-50";
                } else if (respostaAtual === alt.id) {
                  cls = "border-primary bg-primary/5 text-primary font-medium";
                }

                return (
                  <button
                    key={alt.id}
                    onClick={() => !isConfirmada && setRespostas((p) => ({ ...p, [questao.id]: alt.id }))}
                    disabled={isConfirmada || submitting}
                    className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors ${cls}`}
                  >
                    {alt.texto}
                  </button>
                );
              })}
            </div>
          )}

          {/* Fill blank */}
          {questao.tipo === "lacuna" && (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Digite sua resposta..."
                value={respostaAtual || ""}
                onChange={(e) => !isConfirmada && setRespostas((p) => ({ ...p, [questao.id]: e.target.value }))}
                disabled={isConfirmada || submitting}
                className={`flex h-10 w-full rounded-lg border px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors ${
                  isConfirmada
                    ? verificarResposta(questao, respostaAtual)
                      ? "border-success bg-success/10"
                      : "border-destructive bg-destructive/10"
                    : "border-input bg-background"
                }`}
              />
              {isConfirmada && !verificarResposta(questao, respostaAtual) && (
                <p className="text-xs text-success">Resposta correta: {getRespostaCorreta(questao)}</p>
              )}
            </div>
          )}

          {/* Open answer */}
          {questao.tipo === "aberta" && (
            <div className="space-y-2">
              <textarea
                placeholder="Escreva sua resposta em francês..."
                rows={4}
                value={respostaAtual || ""}
                onChange={(e) => !isConfirmada && setRespostas((p) => ({ ...p, [questao.id]: e.target.value }))}
                disabled={isConfirmada || submitting}
                className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors resize-none"
              />
              {isConfirmada && (
                <p className="text-xs text-primary">Resposta enviada. Sua professora irá corrigir em breve.</p>
              )}
            </div>
          )}
        </div>

        {/* Action button */}
        {!isConfirmada ? (
          <button
            onClick={handleConfirmar}
            disabled={!respostaAtual || submitting}
            className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Confirmar
          </button>
        ) : (
          <button
            onClick={handleProxima}
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-accent text-accent-foreground font-semibold text-sm hover:bg-accent-hover transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting && (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            )}
            {questaoAtual < questoes.length - 1 ? "Próxima questão" : submitting ? "Salvando..." : "Finalizar atividade"}
          </button>
        )}
      </main>
    </div>
  );
};

export default StudentActivity;
