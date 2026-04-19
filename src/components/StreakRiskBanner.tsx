import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";

interface Props {
  streak: number;
}

const StreakRiskBanner = ({ streak }: Props) => {
  return (
    <div className="rounded-xl border border-accent bg-streak-bg p-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <AlertTriangle className="h-5 w-5 text-accent shrink-0" />
        <p className="text-sm text-streak-text">
          <span className="font-semibold">Seu streak de {streak} dias está em risco!</span>{" "}
          Complete uma lição hoje para não perder.
        </p>
      </div>
      <Link
        to="/aluno/licoes"
        className="shrink-0 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground hover:bg-accent-hover transition-colors whitespace-nowrap"
      >
        Ir para lições →
      </Link>
    </div>
  );
};

export default StreakRiskBanner;
