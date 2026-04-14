import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  ListChecks,
  TextCursorInput,
  MessageSquareText,
  ChevronUp,
  ChevronDown,
  Trash2,
  ChevronRight,
  Loader2,
} from "lucide-react";

type QuestionType = "multipla_escolha" | "lacuna" | "aberta";

interface Alternative {
  texto: string;
  correta: boolean;
}

interface Question {
  tipo: QuestionType;
  enunciado: string;
  pontos: number;
  alternativas: Alternative[];
  respostaLacuna: string;
  aceitarSemAcento: boolean;
  expanded: boolean;
}

interface Turma {
  id: string;
  nome: string;
}

interface ValidationErrors {
  titulo?: string;
  turma?: string;
  prazo?: string;
  questoes?: string;
  questaoErrors: Record<number, string>;
}

const typeConfig: Record<QuestionType, { label: string; icon: React.ElementType; description: string }> = {
  multipla_escolha: { label: "Múltipla escolha", icon: ListChecks, description: "4 alternativas, 1 correta" },
  lacuna: { label: "Lacunas", icon: TextCursorInput, description: "Preencher espaço em branco" },
  aberta: { label: "Resposta aberta", icon: MessageSquareText, description: "Resposta livre do aluno" },
};

const emptyQuestion = (tipo: QuestionType): Question => ({
  tipo,
  enunciado: "",
  pontos: 10,
  alternativas: tipo === "multipla_escolha"
    ? [{ texto: "", correta: false }, { texto: "", correta: false }, { texto: "", correta: false }, { texto: "", correta: false }]
    : [],
  respostaLacuna: "",
  aceitarSemAcento: true,
  expanded: true,
});

const CreateActivity = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [titulo, setTitulo] = useState("");
  const [turmaSelecionada, setTurmaSelecionada] = useState("");
  const [prazo, setPrazo] = useState("");
  const [questoes, setQuestoes] = useState<Question[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [loadingTurmas, setLoadingTurmas] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({ questaoErrors: {} });
  const [showTypeSelector, setShowTypeSelector] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Fetch turmas
  useEffect(() => {
    if (!profile) return;
    (async () => {
      const { data, error } = await supabase
        .from("turmas")
        .select("id, nome")
        .eq("professor_id", profile.id)
        .order("nome");
      if (!error && data) {
        setTurmas(data);
        if (data.length > 0) setTurmaSelecionada(data[0].id);
      }
      setLoadingTurmas(false);
    })();
  }, [profile]);

  // Unsaved changes warning
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty && !saving) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty, saving]);

  const markDirty = useCallback(() => setDirty(true), []);

  const addQuestion = (tipo: QuestionType) => {
    setQuestoes((prev) => [...prev, emptyQuestion(tipo)]);
    setShowTypeSelector(false);
    markDirty();
  };

  const updateQuestion = (index: number, updates: Partial<Question>) => {
    setQuestoes((prev) => prev.map((q, i) => (i === index ? { ...q, ...updates } : q)));
    markDirty();
  };

  const updateAlternative = (qi: number, ai: number, updates: Partial<Alternative>) => {
    setQuestoes((prev) =>
      prev.map((q, i) =>
        i === qi ? { ...q, alternativas: q.alternativas.map((a, j) => (j === ai ? { ...a, ...updates } : a)) } : q
      )
    );
    markDirty();
  };

  const setCorrectAlternative = (qi: number, ai: number) => {
    setQuestoes((prev) =>
      prev.map((q, i) =>
        i === qi
          ? { ...q, alternativas: q.alternativas.map((a, j) => ({ ...a, correta: j === ai })) }
          : q
      )
    );
    markDirty();
  };

  const removeQuestion = (index: number) => {
    if (!window.confirm(`Remover questão ${index + 1}?`)) return;
    setQuestoes((prev) => prev.filter((_, i) => i !== index));
    markDirty();
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questoes.length) return;
    setQuestoes((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
    markDirty();
  };

  const toggleExpand = (index: number) => {
    updateQuestion(index, { expanded: !questoes[index].expanded });
  };

  // Extract bracket answer for lacuna
  const extractBracketAnswer = (enunciado: string) => {
    const match = enunciado.match(/\[([^\]]+)\]/);
    return match ? match[1] : "";
  };

  const validate = (isDraft: boolean): boolean => {
    const newErrors: ValidationErrors = { questaoErrors: {} };
    let valid = true;

    if (!titulo.trim()) { newErrors.titulo = "Informe um título para a atividade"; valid = false; }
    if (!turmaSelecionada) { newErrors.turma = "Selecione uma turma"; valid = false; }

    if (!prazo) {
      newErrors.prazo = "Informe um prazo válido";
      valid = false;
    } else {
      const prazoDate = new Date(prazo + "T23:59:59");
      if (prazoDate < new Date()) { newErrors.prazo = "O prazo não pode ser no passado"; valid = false; }
    }

    if (!isDraft) {
      if (questoes.length === 0) { newErrors.questoes = "Adicione ao menos uma questão"; valid = false; }

      questoes.forEach((q, i) => {
        if (!q.enunciado.trim()) {
          newErrors.questaoErrors[i] = `Preencha o enunciado da questão ${i + 1}`;
          valid = false;
          return;
        }
        if (q.tipo === "multipla_escolha") {
          if (q.alternativas.some((a) => !a.texto.trim())) {
            newErrors.questaoErrors[i] = `Preencha todas as alternativas da questão ${i + 1}`;
            valid = false;
            return;
          }
          if (!q.alternativas.some((a) => a.correta)) {
            newErrors.questaoErrors[i] = `Marque a alternativa correta da questão ${i + 1}`;
            valid = false;
          }
        }
      });
    }

    setErrors(newErrors);
    return valid;
  };

  const handleSave = async (publicar: boolean) => {
    if (!profile) return;
    if (!validate(!publicar)) return;

    setSaving(true);
    try {
      // Step 1: insert atividade
      const { data: atividade, error: errAtiv } = await supabase
        .from("atividades")
        .insert({
          titulo: titulo.trim(),
          turma_id: turmaSelecionada,
          professor_id: profile.id,
          prazo,
          publicada: publicar,
        })
        .select()
        .single();
      if (errAtiv) throw errAtiv;

      if (questoes.length > 0) {
        // Step 2: insert questoes
        const questoesParaInserir = questoes.map((q, i) => ({
          atividade_id: atividade.id,
          tipo: q.tipo,
          enunciado: q.enunciado.trim(),
          ordem: i + 1,
          pontos: q.pontos,
        }));

        const { data: questoesSalvas, error: errQ } = await supabase
          .from("questoes")
          .insert(questoesParaInserir)
          .select();
        if (errQ) throw errQ;

        // Step 3: insert alternativas for multipla_escolha
        const alternativasParaInserir = (questoesSalvas || []).flatMap((qs, i) => {
          if (questoes[i].tipo !== "multipla_escolha") return [];
          return questoes[i].alternativas.map((alt) => ({
            questao_id: qs.id,
            texto: alt.texto.trim(),
            correta: alt.correta,
          }));
        });

        if (alternativasParaInserir.length > 0) {
          const { error: errAlt } = await supabase.from("alternativas").insert(alternativasParaInserir);
          if (errAlt) throw errAlt;
        }

        // Step 4: insert gabaritos_lacuna
        const gabaritosParaInserir = (questoesSalvas || []).flatMap((qs, i) => {
          if (questoes[i].tipo !== "lacuna") return [];
          return [{
            questao_id: qs.id,
            resposta_correta: questoes[i].respostaLacuna.trim(),
            aceitar_sem_acento: questoes[i].aceitarSemAcento,
          }];
        });

        if (gabaritosParaInserir.length > 0) {
          const { error: errGab } = await supabase.from("gabaritos_lacuna").insert(gabaritosParaInserir);
          if (errGab) throw errGab;
        }
      }

      setDirty(false);
      toast.success(publicar ? "Atividade publicada com sucesso!" : "Rascunho salvo.");
      setTimeout(() => navigate("/professor"), 1500);
    } catch (err) {
      console.error(err);
      toast.error("Não foi possível salvar a atividade. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header
        rightContent={
          <button onClick={() => {
            if (dirty && !window.confirm("Você tem alterações não salvas. Deseja sair?")) return;
            navigate("/professor");
          }} className="text-sm text-primary-foreground/80 hover:text-primary-foreground">
            ← Voltar
          </button>
        }
      />
      <main className="container py-6 max-w-2xl space-y-6">
        <h1 className="text-xl font-bold text-foreground">Nova atividade</h1>

        {/* Basic info card */}
        <div className="fluenco-card space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-semibold text-foreground">Título</label>
            <input
              type="text"
              placeholder="Ex: Les verbes du premier groupe"
              value={titulo}
              onChange={(e) => { setTitulo(e.target.value); markDirty(); }}
              disabled={saving}
              className="flex h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors disabled:opacity-50"
            />
            {errors.titulo && <p className="text-xs text-destructive">{errors.titulo}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-foreground">Turma</label>
              {loadingTurmas ? (
                <Skeleton className="h-10 w-full rounded-xl" />
              ) : turmas.length === 0 ? (
                <p className="text-xs text-muted-foreground bg-accent/10 rounded-xl p-3">
                  Você não possui turmas vinculadas. Solicite ao coordenador do CEL.
                </p>
              ) : (
                <select
                  value={turmaSelecionada}
                  onChange={(e) => { setTurmaSelecionada(e.target.value); markDirty(); }}
                  disabled={saving}
                  className="flex h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors disabled:opacity-50"
                >
                  {turmas.map((t) => (
                    <option key={t.id} value={t.id}>{t.nome}</option>
                  ))}
                </select>
              )}
              {errors.turma && <p className="text-xs text-destructive">{errors.turma}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-sm font-semibold text-foreground">Prazo</label>
              <input
                type="date"
                value={prazo}
                onChange={(e) => { setPrazo(e.target.value); markDirty(); }}
                disabled={saving}
                className="flex h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors disabled:opacity-50"
              />
              {errors.prazo && <p className="text-xs text-destructive">{errors.prazo}</p>}
            </div>
          </div>
        </div>

        {/* Questions section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Questões ({questoes.length})</h2>
            {errors.questoes && <p className="text-xs text-destructive">{errors.questoes}</p>}
          </div>

          {questoes.map((q, qi) => (
            <div key={qi} className="fluenco-card space-y-3 overflow-hidden">
              {/* Question header */}
              <div
                className="flex items-center gap-2 cursor-pointer select-none"
                onClick={() => toggleExpand(qi)}
              >
                <ChevronRight className={`h-4 w-4 text-muted-foreground transition-transform ${q.expanded ? "rotate-90" : ""}`} />
                <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                  {typeConfig[q.tipo].label}
                </span>
                <span className="text-sm text-foreground truncate flex-1">
                  {q.enunciado || `Questão ${qi + 1}`}
                </span>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => moveQuestion(qi, -1)} disabled={qi === 0 || saving} className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30">
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button onClick={() => moveQuestion(qi, 1)} disabled={qi === questoes.length - 1 || saving} className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30">
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <button onClick={() => removeQuestion(qi)} disabled={saving} className="p-1 text-destructive hover:text-destructive/80 disabled:opacity-30">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {errors.questaoErrors[qi] && (
                <p className="text-xs text-destructive">{errors.questaoErrors[qi]}</p>
              )}

              {q.expanded && (
                <div className="space-y-3 pt-1">
                  <input
                    type="text"
                    placeholder="Enunciado da questão"
                    value={q.enunciado}
                    onChange={(e) => {
                      const val = e.target.value;
                      const updates: Partial<Question> = { enunciado: val };
                      if (q.tipo === "lacuna") {
                        updates.respostaLacuna = extractBracketAnswer(val);
                      }
                      updateQuestion(qi, updates);
                    }}
                    disabled={saving}
                    className="flex h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors disabled:opacity-50"
                  />

                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">Pontos:</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={q.pontos}
                      onChange={(e) => updateQuestion(qi, { pontos: parseInt(e.target.value) || 10 })}
                      disabled={saving}
                      className="h-8 w-20 rounded-lg border border-border bg-background px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors disabled:opacity-50"
                    />
                  </div>

                  {/* Multiple choice */}
                  {q.tipo === "multipla_escolha" && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">Clique no radio para marcar a alternativa correta:</p>
                      {q.alternativas.map((alt, ai) => (
                        <div key={ai} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setCorrectAlternative(qi, ai)}
                            disabled={saving}
                            className={`flex-shrink-0 h-5 w-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                              alt.correta
                                ? "border-success bg-success"
                                : "border-border hover:border-primary"
                            } disabled:opacity-50`}
                          >
                            {alt.correta && <div className="h-2 w-2 rounded-full bg-white" />}
                          </button>
                          <input
                            type="text"
                            placeholder={`Alternativa ${String.fromCharCode(65 + ai)}`}
                            value={alt.texto}
                            onChange={(e) => updateAlternative(qi, ai, { texto: e.target.value })}
                            disabled={saving}
                            className="flex h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors disabled:opacity-50"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Lacuna */}
                  {q.tipo === "lacuna" && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Use [ ] para indicar a lacuna. Ex: Nous [allons] au marché
                      </p>
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-muted-foreground whitespace-nowrap">Resposta correta:</label>
                        <input
                          type="text"
                          value={q.respostaLacuna}
                          onChange={(e) => updateQuestion(qi, { respostaLacuna: e.target.value })}
                          disabled={saving}
                          className="flex h-9 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors disabled:opacity-50"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={q.aceitarSemAcento}
                          onChange={(e) => updateQuestion(qi, { aceitarSemAcento: e.target.checked })}
                          disabled={saving}
                          className="rounded"
                        />
                        Aceitar resposta sem acento
                      </label>
                    </div>
                  )}

                  {/* Aberta */}
                  {q.tipo === "aberta" && (
                    <p className="text-xs text-muted-foreground italic">
                      O aluno responderá livremente. A correção será feita manualmente pelo professor.
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add question */}
        {showTypeSelector ? (
          <div className="grid grid-cols-3 gap-3">
            {(Object.entries(typeConfig) as [QuestionType, typeof typeConfig[QuestionType]][]).map(([tipo, cfg]) => {
              const Icon = cfg.icon;
              return (
                <button
                  key={tipo}
                  onClick={() => addQuestion(tipo)}
                  disabled={saving}
                  className="fluenco-card flex flex-col items-center gap-2 p-4 hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Icon className="h-6 w-6 text-primary" />
                  <span className="text-xs font-semibold text-foreground">{cfg.label}</span>
                  <span className="text-[10px] text-muted-foreground text-center">{cfg.description}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <button
            onClick={() => setShowTypeSelector(true)}
            disabled={saving}
            className="w-full h-11 rounded-xl border-2 border-dashed border-border text-sm font-semibold text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
          >
            + Adicionar questão
          </button>
        )}

        {/* Action buttons */}
        <div className="flex gap-3 pb-8">
          <button
            onClick={() => handleSave(false)}
            disabled={saving || turmas.length === 0}
            className="flex-1 h-11 rounded-xl border border-border bg-background text-sm font-semibold text-foreground hover:bg-muted transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar rascunho
          </button>
          <button
            onClick={() => handleSave(true)}
            disabled={saving || turmas.length === 0}
            className="flex-1 h-11 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:opacity-90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Publicar atividade
          </button>
        </div>
      </main>
    </div>
  );
};

export default CreateActivity;
