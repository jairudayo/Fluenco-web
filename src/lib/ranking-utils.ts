import { supabase } from "@/integrations/supabase/client";

/**
 * Registra pontos no ranking semanal e recalcula posições da turma.
 * Chamar sempre depois de incrementar Francs do aluno.
 */
export async function registrarPontosRanking(
  alunoId: string,
  turmaId: string | null,
  pontos: number
) {
  if (!turmaId || pontos <= 0) return;
  try {
    await supabase.rpc("registrar_pontos_ranking", {
      p_aluno_id: alunoId,
      p_turma_id: turmaId,
      p_pontos: pontos,
    });
    await supabase.rpc("atualizar_posicoes_ranking", {
      p_turma_id: turmaId,
    });
  } catch (e) {
    console.error("Erro ao registrar pontos no ranking:", e);
  }
}

/** Retorna a segunda-feira (yyyy-mm-dd) da semana atual. */
export function getSemanaInicio(date: Date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  // Postgres date_trunc('week') usa segunda como início (ISO).
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split("T")[0];
}

export function formatPeriodoSemana(semanaInicio: string): string {
  const start = new Date(semanaInicio + "T00:00:00");
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const mesIni = meses[start.getMonth()];
  const mesFim = meses[end.getMonth()];
  if (mesIni === mesFim) {
    return `${start.getDate()} a ${end.getDate()} de ${mesFim}`;
  }
  return `${start.getDate()} ${mesIni} a ${end.getDate()} ${mesFim}`;
}

/** Classes Tailwind para a moldura do avatar conforme item equipado. */
export function molduraClasses(moldura: string | undefined | null): string {
  switch (moldura) {
    case "gold":
      return "ring-2 ring-accent shadow-[0_0_8px_hsl(var(--accent)/0.4)]";
    case "royal":
      return "ring-2 ring-primary";
    case "rainbow":
      return "ring-2 ring-transparent [background:linear-gradient(white,white)_padding-box,linear-gradient(45deg,#ff0080,#ff8c00,#ffd700,#00c853,#00b0ff,#7c4dff)_border-box] border-2 border-transparent";
    default:
      return "ring-1 ring-border";
  }
}
