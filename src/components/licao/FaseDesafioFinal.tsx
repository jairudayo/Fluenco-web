import { useMemo, useState } from "react";
import { shuffle } from "@/lib/licao-utils";

interface Props {
  conteudo: {
    descricao: string;
    palavras: string[];
    resposta_correta: string[];
    dica: string;
  };
  onConcluido: (acertos: number, total: number) => void;
}

const FaseDesafioFinal = ({ conteudo, onConcluido }: Props) => {
  const embaralhadas = useMemo(
    () => shuffle(conteudo.palavras.map((p, i) => ({ id: i, texto: p }))),
    [conteudo.palavras]
  );
  const [disponiveis, setDisponiveis] = useState(embaralhadas);
  const [montadas, setMontadas] = useState<{ id: number; texto: string }[]>([]);
  const [verificado, setVerificado] = useState(false);
  const [acertou, setAcertou] = useState(false);

  const adicionar = (item: { id: number; texto: string }) => {
    if (verificado) return;
    setMontadas((m) => [...m, item]);
    setDisponiveis((d) => d.filter((x) => x.id !== item.id));
  };

  const remover = (item: { id: number; texto: string }) => {
    if (verificado) return;
    setMontadas((m) => m.filter((x) => x.id !== item.id));
    setDisponiveis((d) => [...d, item]);
  };

  const verificar = () => {
    const ok =
      montadas.length === conteudo.resposta_correta.length &&
      montadas.every((m, i) => m.texto === conteudo.resposta_correta[i]);
    setAcertou(ok);
    setVerificado(true);
  };

  const finalizar = () => onConcluido(acertou ? 1 : 0, 1);

  return (
    <div className="space-y-4 relative">
      <p className="text-sm text-muted-foreground">{conteudo.descricao}</p>

      {/* Área de montagem */}
      <div className="min-h-[80px] rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 p-3 flex flex-wrap gap-2">
        {montadas.length === 0 && (
          <p className="text-xs text-muted-foreground self-center w-full text-center">
            Toque nas palavras abaixo para montar a frase
          </p>
        )}
        {montadas.map((item) => (
          <button
            key={item.id}
            onClick={() => remover(item)}
            disabled={verificado}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${
              verificado
                ? acertou
                  ? "bg-success/15 border-success text-success"
                  : "bg-destructive/15 border-destructive text-destructive"
                : "bg-card border-primary/40 hover:border-destructive hover:text-destructive"
            }`}
          >
            {item.texto}
            {!verificado && <span className="ml-1.5 opacity-60">×</span>}
          </button>
        ))}
      </div>

      {/* Banco de palavras */}
      <div className="flex flex-wrap gap-2">
        {disponiveis.map((item) => (
          <button
            key={item.id}
            onClick={() => adicionar(item)}
            disabled={verificado}
            className="px-3 py-1.5 rounded-lg text-sm font-medium bg-muted border border-border hover:border-primary hover:bg-primary/5 transition-colors"
          >
            {item.texto}
          </button>
        ))}
      </div>

      {verificado && !acertou && (
        <div className="rounded-lg bg-streak-bg p-3 text-sm space-y-1">
          <p className="font-semibold text-streak-text">Resposta correta:</p>
          <p className="text-foreground">{conteudo.resposta_correta.join(" ")}</p>
          <p className="text-xs text-muted-foreground italic mt-2">💡 {conteudo.dica}</p>
        </div>
      )}

      {verificado && acertou && (
        <div className="rounded-lg bg-success/10 border border-success/30 p-3 text-center text-success font-semibold">
          🎉 Parfait! Você gabaritou o desafio!
        </div>
      )}

      {!verificado ? (
        <button
          onClick={verificar}
          disabled={disponiveis.length > 0}
          className="w-full h-11 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary-hover transition-colors disabled:opacity-50"
        >
          Verificar
        </button>
      ) : (
        <button
          onClick={finalizar}
          className="w-full h-11 rounded-lg bg-accent text-accent-foreground font-semibold text-sm hover:bg-accent-hover transition-colors"
        >
          Finalizar fase
        </button>
      )}

      {/* Confete simples */}
      {verificado && acertou && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          {Array.from({ length: 30 }).map((_, i) => (
            <span
              key={i}
              className="absolute top-0 text-2xl animate-in slide-in-from-top fade-in"
              style={{
                left: `${Math.random() * 100}%`,
                animationDuration: `${1500 + Math.random() * 1500}ms`,
                animationDelay: `${Math.random() * 400}ms`,
                transform: `translateY(100vh) rotate(${Math.random() * 360}deg)`,
                transition: "transform 2s ease-out",
              }}
            >
              {["🎉", "✨", "⭐", "🎊"][i % 4]}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default FaseDesafioFinal;
