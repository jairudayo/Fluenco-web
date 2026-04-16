import { useMemo, useState } from "react";
import ProgressBar from "@/components/ProgressBar";
import { normalize } from "@/lib/licao-utils";

interface Frase {
  texto: string;
  resposta: string;
}

interface Props {
  conteudo: { frases: Frase[] };
  onConcluido: (acertos: number, total: number) => void;
}

const FaseLacuna = ({ conteudo, onConcluido }: Props) => {
  const [idx, setIdx] = useState(0);
  const [valor, setValor] = useState("");
  const [travada, setTravada] = useState(false);
  const [acertos, setAcertos] = useState(0);

  const frase = conteudo.frases[idx];
  const total = conteudo.frases.length;

  const partes = useMemo(() => frase.texto.split(/\[[^\]]+\]/), [frase]);
  const acertou = travada && normalize(valor) === normalize(frase.resposta);

  const confirmar = () => {
    if (!valor.trim()) return;
    setTravada(true);
    if (normalize(valor) === normalize(frase.resposta)) {
      setAcertos((a) => a + 1);
    }
  };

  const proxima = () => {
    if (idx + 1 >= total) {
      onConcluido(acertos, total);
      return;
    }
    setIdx((i) => i + 1);
    setValor("");
    setTravada(false);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Frase {idx + 1} de {total}</span>
          <span>{acertos} acerto(s)</span>
        </div>
        <ProgressBar value={((idx + (travada ? 1 : 0)) / total) * 100} />
      </div>

      <div className="text-base leading-relaxed flex flex-wrap items-center gap-x-1 gap-y-2">
        {partes.map((parte, i) => (
          <span key={i} className="contents">
            <span>{parte}</span>
            {i < partes.length - 1 && (
              <input
                type="text"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                disabled={travada}
                placeholder="..."
                className={`inline-block min-w-[120px] px-3 py-1 rounded-md border-2 text-sm font-medium outline-none transition-colors ${
                  travada
                    ? acertou
                      ? "border-success bg-success/10 text-success"
                      : "border-destructive bg-destructive/10 text-destructive"
                    : "border-primary/40 focus:border-primary bg-card"
                }`}
              />
            )}
          </span>
        ))}
      </div>

      {travada && !acertou && (
        <p className="text-xs text-muted-foreground">
          Resposta correta: <span className="font-semibold text-success">{frase.resposta}</span>
        </p>
      )}

      {!travada ? (
        <button
          onClick={confirmar}
          disabled={!valor.trim()}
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

export default FaseLacuna;
