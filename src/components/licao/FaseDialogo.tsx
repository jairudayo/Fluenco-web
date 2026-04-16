import { useEffect, useRef, useState } from "react";

interface Fala {
  autor: string;
  texto?: string;
  opcoes?: string[];
  correta?: number;
  feedback_certo?: string;
  feedback_errado?: string;
}

interface Props {
  conteudo: {
    personagem: string;
    avatar: string;
    falas: Fala[];
  };
  onConcluido: (acertos: number, total: number) => void;
}

const FaseDialogo = ({ conteudo, onConcluido }: Props) => {
  const [visiveis, setVisiveis] = useState<number>(0);
  const [respostas, setRespostas] = useState<Record<number, number>>({});
  const [feedbackAtivo, setFeedbackAtivo] = useState<{ idx: number; correto: boolean; msg: string } | null>(null);
  const [acertos, setAcertos] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-revelar falas do personagem em sequência
  useEffect(() => {
    if (visiveis >= conteudo.falas.length) return;
    const fala = conteudo.falas[visiveis];
    if (fala.opcoes) return; // Espera resposta do aluno
    const t = setTimeout(() => setVisiveis((v) => v + 1), visiveis === 0 ? 100 : 800);
    return () => clearTimeout(t);
  }, [visiveis, conteudo.falas]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [visiveis, feedbackAtivo]);

  const handleEscolha = (falaIdx: number, opcaoIdx: number) => {
    if (respostas[falaIdx] !== undefined) return;
    const fala = conteudo.falas[falaIdx];
    const correto = opcaoIdx === fala.correta;
    setRespostas((r) => ({ ...r, [falaIdx]: opcaoIdx }));
    if (correto) setAcertos((a) => a + 1);
    setFeedbackAtivo({
      idx: falaIdx,
      correto,
      msg: correto ? fala.feedback_certo || "Bem!" : fala.feedback_errado || "Tente prestar mais atenção.",
    });
    setTimeout(() => {
      setFeedbackAtivo(null);
      setVisiveis((v) => v + 1);
    }, 1800);
  };

  // Detectar fim do diálogo
  useEffect(() => {
    if (visiveis >= conteudo.falas.length) {
      const totalOpcoes = conteudo.falas.filter((f) => f.opcoes).length;
      const t = setTimeout(() => onConcluido(acertos, totalOpcoes), 600);
      return () => clearTimeout(t);
    }
  }, [visiveis, conteudo.falas, acertos, onConcluido]);

  return (
    <div ref={scrollRef} className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
      {conteudo.falas.slice(0, visiveis + 1).map((fala, i) => {
        const isAluno = fala.autor === "Você";
        const ativo = i === visiveis;
        const respondida = respostas[i] !== undefined;

        if (!isAluno && i > visiveis) return null;

        return (
          <div key={i} className={`flex gap-2 animate-in fade-in slide-in-from-bottom-2 duration-300 ${isAluno ? "flex-row-reverse" : ""}`}>
            {!isAluno && (
              <div className="h-9 w-9 shrink-0 rounded-full bg-primary/10 flex items-center justify-center text-lg">
                {conteudo.avatar}
              </div>
            )}
            <div className={`max-w-[80%] space-y-2 ${isAluno ? "items-end" : ""}`}>
              {!isAluno && (
                <>
                  <p className="text-xs font-semibold text-muted-foreground px-1">{fala.autor}</p>
                  <div className="rounded-2xl rounded-tl-sm bg-muted px-4 py-2.5 text-sm">
                    {fala.texto}
                  </div>
                </>
              )}
              {isAluno && fala.opcoes && ativo && !respondida && (
                <div className="space-y-2">
                  {fala.opcoes.map((op, j) => (
                    <button
                      key={j}
                      onClick={() => handleEscolha(i, j)}
                      className="block w-full text-left rounded-2xl rounded-tr-sm border border-border bg-card px-4 py-2.5 text-sm hover:border-primary hover:bg-primary/5 transition-colors"
                    >
                      {op}
                    </button>
                  ))}
                </div>
              )}
              {isAluno && respondida && (
                <div
                  className={`rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm ${
                    respostas[i] === fala.correta
                      ? "bg-success/10 text-success border border-success/30"
                      : "bg-destructive/10 text-destructive border border-destructive/30"
                  }`}
                >
                  {fala.opcoes![respostas[i]]}
                </div>
              )}
              {feedbackAtivo?.idx === i && (
                <p className={`text-xs italic px-1 ${feedbackAtivo.correto ? "text-success" : "text-destructive"}`}>
                  {feedbackAtivo.msg}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default FaseDialogo;
