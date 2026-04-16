import { useState } from "react";
import ProgressBar from "@/components/ProgressBar";

interface Questao {
  enunciado: string;
  alternativas: string[];
  correta: number;
}

interface Props {
  conteudo: { questoes: Questao[] };
  onConcluido: (acertos: number, total: number) => void;
}

const FaseMultiplaEscolha = ({ conteudo, onConcluido }: Props) => {
  const [idx, setIdx] = useState(0);
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const [travada, setTravada] = useState(false);
  const [acertos, setAcertos] = useState(0);

  const q = conteudo.questoes[idx];
  const total = conteudo.questoes.length;

  const confirmar = () => {
    if (selecionada === null) return;
    setTravada(true);
    if (selecionada === q.correta) setAcertos((a) => a + 1);
  };

  const proxima = () => {
    if (idx + 1 >= total) {
      onConcluido(acertos, total);
      return;
    }
    setIdx((i) => i + 1);
    setSelecionada(null);
    setTravada(false);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Questão {idx + 1} de {total}</span>
          <span>{acertos} acerto(s)</span>
        </div>
        <ProgressBar value={((idx + (travada ? 1 : 0)) / total) * 100} />
      </div>

      <p className="font-medium">{q.enunciado}</p>

      <div className="space-y-2">
        {q.alternativas.map((alt, i) => {
          let style = "border-border hover:border-primary/40";
          if (travada) {
            if (i === q.correta) style = "border-success bg-success/10 text-success font-medium";
            else if (i === selecionada) style = "border-destructive bg-destructive/10 text-destructive";
            else style = "border-border opacity-50";
          } else if (i === selecionada) {
            style = "border-primary bg-primary/5";
          }
          return (
            <button
              key={i}
              onClick={() => !travada && setSelecionada(i)}
              disabled={travada}
              className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-all ${style}`}
            >
              {alt}
            </button>
          );
        })}
      </div>

      {!travada ? (
        <button
          onClick={confirmar}
          disabled={selecionada === null}
          className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors disabled:opacity-50"
        >
          Confirmar
        </button>
      ) : (
        <button
          onClick={proxima}
          className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors"
        >
          {idx + 1 >= total ? "Concluir fase" : "Próxima"}
        </button>
      )}
    </div>
  );
};

export default FaseMultiplaEscolha;
