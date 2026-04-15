import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { Skeleton } from "@/components/ui/skeleton";
import { format, isPast } from "date-fns";
import { toast } from "@/hooks/use-toast";
import { ChevronDown, ChevronUp, Check, X, Clock, ArrowLeft } from "lucide-react";

interface Questao {
  id: string;
  enunciado: string;
  tipo: string;
  pontos: number;
  ordem: number;
}

interface Resposta {
  id: string;
  questao_id: string;
  resposta_texto: string | null;
  correta: boolean | null;
  pontos_obtidos: number;
  feedback_professor: string | null;
  questoes: Questao;
}

interface Entrega {
  id: string;
  aluno_id: string;
  status: string;
  pontuacao_total: number | null;
  entregue_em: string | null;
  profiles: { nome: string };
  respostas: Resposta[];
}

interface AlunoNaoEntregou {
  id: string;
  nome: string;
}

// Local correction state per resposta
interface CorrecaoLocal {
  pontos: string;
  feedback: string;
  dirty: boolean;
  saving: boolean;
  saved: boolean;
}

const TeacherSubmissions = () => {
  const { atividadeId } = useParams<{ atividadeId: string }>();
  const { profile } = useAuth();
  const [atividade, setAtividade] = useState<any>(null);
  const [entregas, setEntregas] = useState<Entrega[]>([]);
  const [naoEntregaram, setNaoEntregaram] = useState<AlunoNaoEntregou[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedEntrega, setExpandedEntrega] = useState<string | null>(null);
  const [correcoes, setCorrecoes] = useState<Record<string, CorrecaoLocal>>({});

  const fetchData = useCallback(async () => {
    if (!profile || !atividadeId) return;
    setLoading(true);
    setError(null);

    try {
      // Fetch activity info
      const { data: atv, error: atvErr } = await supabase
        .from("atividades")
        .select("*, turmas(nome)")
        .eq("id", atividadeId)
        .single();
      if (atvErr) throw atvErr;
      setAtividade(atv);

      // Fetch submissions with answers and student names
      const { data: entregasData, error: entErr } = await supabase
        .from("entregas")
        .select("*, profiles(nome), respostas(*, questoes(id, enunciado, tipo, pontos, ordem))")
        .eq("atividade_id", atividadeId)
        .order("entregue_em");
      if (entErr) throw entErr;

      // Sort respostas by questao ordem
      const sorted = (entregasData || []).map((e: any) => ({
        ...e,
        respostas: [...(e.respostas || [])].sort(
          (a: any, b: any) => (a.questoes?.ordem || 0) - (b.questoes?.ordem || 0)
        ),
      }));
      setEntregas(sorted);

      // Initialize correction state for open questions
      const newCorrecoes: Record<string, CorrecaoLocal> = {};
      sorted.forEach((e: any) => {
        e.respostas.forEach((r: any) => {
          if (r.questoes?.tipo === "aberta") {
            newCorrecoes[r.id] = {
              pontos: r.correta !== null ? String(r.pontos_obtidos) : "",
              feedback: r.feedback_professor || "",
              dirty: false,
              saving: false,
              saved: r.correta !== null,
            };
          }
        });
      });
      setCorrecoes(newCorrecoes);

      // Fetch students who didn't submit
      const { data: todosAlunos } = await supabase
        .from("profiles")
        .select("id, nome")
        .eq("turma_id", atv.turma_id)
        .eq("role", "aluno");

      const entregaram = new Set((entregasData || []).map((e: any) => e.aluno_id));
      setNaoEntregaram((todosAlunos || []).filter((a) => !entregaram.has(a.id)));
    } catch {
      setError("Não foi possível carregar as entregas. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, [profile, atividadeId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Warn on unsaved changes
  useEffect(() => {
    const hasDirty = Object.values(correcoes).some((c) => c.dirty);
    const handler = (e: BeforeUnloadEvent) => {
      if (hasDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [correcoes]);

  const updateCorrecao = (respostaId: string, field: "pontos" | "feedback", value: string) => {
    setCorrecoes((prev) => ({
      ...prev,
      [respostaId]: { ...prev[respostaId], [field]: value, dirty: true, saved: false },
    }));
  };

  const salvarCorrecao = async (resposta: Resposta, entregaId: string, alunoId: string) => {
    const c = correcoes[resposta.id];
    if (!c || c.pontos === "") return;

    const pontosObtidos = Math.min(Math.max(0, parseInt(c.pontos) || 0), resposta.questoes.pontos);

    setCorrecoes((prev) => ({
      ...prev,
      [resposta.id]: { ...prev[resposta.id], saving: true },
    }));

    try {
      // Update the answer
      const { error: updErr } = await supabase
        .from("respostas")
        .update({
          pontos_obtidos: pontosObtidos,
          feedback_professor: c.feedback || null,
          correta: pontosObtidos > 0,
        })
        .eq("id", resposta.id);
      if (updErr) throw updErr;

      // Recalculate total score
      const { data: todasRespostas } = await supabase
        .from("respostas")
        .select("pontos_obtidos")
        .eq("entrega_id", entregaId);

      const novaPontuacao = (todasRespostas || []).reduce((acc, r) => acc + (r.pontos_obtidos || 0), 0);

      // Check if there are still uncorrected open questions
      const { count: pendentes } = await supabase
        .from("respostas")
        .select("*", { count: "exact", head: true })
        .eq("entrega_id", entregaId)
        .is("correta", null);

      // Get old score before update
      const entregaAtual = entregas.find((e) => e.id === entregaId);
      const pontuacaoAnterior = entregaAtual?.pontuacao_total || 0;

      await supabase
        .from("entregas")
        .update({
          pontuacao_total: novaPontuacao,
          status: (pendentes || 0) === 0 ? "corrigida" : "entregue",
        })
        .eq("id", entregaId);

      // Update student's Francs with the difference
      const diferenca = novaPontuacao - pontuacaoAnterior;
      if (diferenca > 0) {
        await supabase.rpc("incrementar_francs", {
          aluno_id: alunoId,
          quantidade: diferenca,
        });
      }

      // Update local state
      setCorrecoes((prev) => ({
        ...prev,
        [resposta.id]: { ...prev[resposta.id], saving: false, dirty: false, saved: true },
      }));

      // Update entregas state
      setEntregas((prev) =>
        prev.map((e) =>
          e.id === entregaId
            ? {
                ...e,
                pontuacao_total: novaPontuacao,
                status: (pendentes || 0) === 0 ? "corrigida" : "entregue",
                respostas: e.respostas.map((r) =>
                  r.id === resposta.id
                    ? { ...r, pontos_obtidos: pontosObtidos, correta: pontosObtidos > 0, feedback_professor: c.feedback || null }
                    : r
                ),
              }
            : e
        )
      );

      // Reset "saved" indicator after 2s
      setTimeout(() => {
        setCorrecoes((prev) => ({
          ...prev,
          [resposta.id]: { ...prev[resposta.id], saved: false },
        }));
      }, 2000);
    } catch {
      setCorrecoes((prev) => ({
        ...prev,
        [resposta.id]: { ...prev[resposta.id], saving: false },
      }));
      toast({ title: "Erro ao salvar correção", description: "Tente novamente.", variant: "destructive" });
    }
  };

  const getEntregaStatus = (entrega: Entrega) => {
    const abertas = entrega.respostas.filter((r) => r.questoes?.tipo === "aberta");
    if (abertas.length === 0) return "corrigida";
    const pendentes = abertas.filter((r) => r.correta === null);
    if (pendentes.length === 0) return "corrigida";
    if (pendentes.length < abertas.length) return "parcial";
    return "pendente";
  };

  const prazoPassou = atividade ? isPast(new Date(atividade.prazo + "T23:59:59")) : false;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-6 space-y-6 max-w-2xl">
        {/* Back link */}
        <Link to="/professor" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" /> Voltar ao dashboard
        </Link>

        {error && (
          <div className="rounded-xl bg-streak-bg border border-streak-text/20 px-4 py-3 flex items-center justify-between">
            <p className="text-sm text-streak-text">{error}</p>
            <button onClick={fetchData} className="text-xs font-semibold text-streak-text underline hover:no-underline">
              Tentar novamente
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : !atividade ? (
          <div className="fluenco-card text-center py-8">
            <p className="text-sm text-muted-foreground">Atividade não encontrada.</p>
          </div>
        ) : (
          <>
            {/* Activity header */}
            <div className="fluenco-card space-y-1">
              <h1 className="text-lg font-bold">{atividade.titulo}</h1>
              <p className="text-xs text-muted-foreground">
                {(atividade as any).turmas?.nome} · Prazo: {format(new Date(atividade.prazo), "dd/MM/yyyy")}
              </p>
              <p className="text-xs text-muted-foreground">
                {entregas.length} entrega{entregas.length !== 1 ? "s" : ""} · {naoEntregaram.length} pendente{naoEntregaram.length !== 1 ? "s" : ""}
              </p>
            </div>

            {/* Submissions */}
            {entregas.length === 0 ? (
              <div className="fluenco-card text-center py-10 space-y-2">
                <Clock className="h-10 w-10 mx-auto text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">Nenhuma entrega ainda. Aguarde os alunos responderem.</p>
              </div>
            ) : (
              <section className="space-y-3">
                <h2 className="text-base font-bold">Entregas</h2>
                {entregas.map((entrega) => {
                  const status = getEntregaStatus(entrega);
                  const isExpanded = expandedEntrega === entrega.id;
                  const maxPontos = entrega.respostas.reduce((acc, r) => acc + (r.questoes?.pontos || 0), 0);

                  return (
                    <div key={entrega.id} className="fluenco-card p-0 overflow-hidden">
                      {/* Header */}
                      <button
                        onClick={() => setExpandedEntrega(isExpanded ? null : entrega.id)}
                        className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors"
                      >
                        <div className="space-y-0.5">
                          <p className="font-medium text-sm">{entrega.profiles?.nome || "Aluno"}</p>
                          <p className="text-xs text-muted-foreground">
                            {entrega.entregue_em ? format(new Date(entrega.entregue_em), "dd/MM/yyyy HH:mm") : "—"} · {entrega.pontuacao_total ?? 0}/{maxPontos} pts
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              status === "corrigida"
                                ? "bg-success/10 text-success"
                                : status === "parcial"
                                ? "bg-streak-bg text-streak-text"
                                : "bg-streak-bg text-streak-text"
                            }`}
                          >
                            {status === "corrigida" ? "Corrigida" : status === "parcial" ? "Parcialmente corrigida" : "Aguardando correção"}
                          </span>
                          {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                        </div>
                      </button>

                      {/* Expanded content */}
                      {isExpanded && (
                        <div className="border-t border-border px-4 py-4 space-y-4">
                          {entrega.respostas.map((r, idx) => {
                            const q = r.questoes;
                            if (!q) return null;
                            const isAberta = q.tipo === "aberta";
                            const c = correcoes[r.id];

                            return (
                              <div key={r.id} className="rounded-lg border border-border p-3 space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-start gap-2">
                                    <span className="text-xs font-bold text-muted-foreground mt-0.5">Q{idx + 1}</span>
                                    <div>
                                      <p className="text-sm font-medium">{q.enunciado}</p>
                                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                        {q.tipo === "multipla_escolha" ? "Múltipla escolha" : q.tipo === "lacuna" ? "Lacuna" : "Aberta"}
                                      </span>
                                    </div>
                                  </div>
                                  {!isAberta && (
                                    <span className={`shrink-0 ${r.correta ? "text-success" : "text-destructive"}`}>
                                      {r.correta ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                                    </span>
                                  )}
                                </div>

                                {/* Student answer */}
                                <div className="rounded-md bg-muted/50 px-3 py-2">
                                  <p className="text-xs text-muted-foreground mb-0.5">Resposta do aluno:</p>
                                  <p className="text-sm">{r.resposta_texto || <span className="italic text-muted-foreground">Sem resposta</span>}</p>
                                </div>

                                {/* Objective: read-only result */}
                                {!isAberta && (
                                  <p className="text-xs text-muted-foreground">
                                    {r.pontos_obtidos}/{q.pontos} pts
                                  </p>
                                )}

                                {/* Open question: correction form */}
                                {isAberta && c && (
                                  <div className="space-y-2 pt-1">
                                    <div className="flex items-center gap-2">
                                      <label className="text-xs font-medium text-muted-foreground">Pontuação:</label>
                                      <input
                                        type="number"
                                        min={0}
                                        max={q.pontos}
                                        value={c.pontos}
                                        onChange={(e) => updateCorrecao(r.id, "pontos", e.target.value)}
                                        className="w-16 rounded-md border border-input bg-background px-2 py-1 text-sm"
                                        disabled={c.saving}
                                      />
                                      <span className="text-xs text-muted-foreground">/ {q.pontos} pts</span>
                                    </div>
                                    <textarea
                                      placeholder="Escreva um comentário para o aluno (opcional)"
                                      value={c.feedback}
                                      onChange={(e) => updateCorrecao(r.id, "feedback", e.target.value)}
                                      rows={3}
                                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground resize-none"
                                      disabled={c.saving}
                                    />
                                    <button
                                      onClick={() => salvarCorrecao(r, entrega.id, entrega.aluno_id)}
                                      disabled={c.pontos === "" || c.saving}
                                      className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                                        c.saved
                                          ? "bg-success/10 text-success"
                                          : "bg-accent text-accent-foreground hover:bg-accent-hover"
                                      }`}
                                    >
                                      {c.saving ? (
                                        <span className="inline-flex items-center gap-1">
                                          <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                          Salvando...
                                        </span>
                                      ) : c.saved ? (
                                        "✓ Salvo"
                                      ) : (
                                        "Salvar correção"
                                      )}
                                    </button>
                                  </div>
                                )}

                                {/* Show existing feedback for already corrected */}
                                {isAberta && c && !c.dirty && r.feedback_professor && r.correta !== null && (
                                  <div className="rounded-md bg-primary/5 px-3 py-2">
                                    <p className="text-xs text-muted-foreground mb-0.5">Feedback anterior:</p>
                                    <p className="text-sm">{r.feedback_professor}</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            {/* Students who didn't submit */}
            {naoEntregaram.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base font-bold">Não entregaram</h2>
                <div className="fluenco-card divide-y divide-border p-0">
                  {naoEntregaram.map((aluno) => (
                    <div key={aluno.id} className="flex items-center justify-between px-4 py-3">
                      <p className="text-sm">{aluno.nome}</p>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          prazoPassou ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {prazoPassou ? "Não entregou" : "Pendente"}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default TeacherSubmissions;
