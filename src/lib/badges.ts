import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { lessons, getLessonsByLevel } from "@/data/lessons";
import { getSemanaInicio } from "@/lib/ranking-utils";

export interface BadgeCatalogItem {
  code: string;
  title: string;
  description: string;
  icon: string;
}

/** Award a badge on the server. Shows toast only if it was unlocked NOW. */
export async function awardBadge(code: string, meta?: { title: string; icon: string }) {
  try {
    const { data, error } = await supabase.rpc("award_badge" as any, { p_code: code });
    if (error) {
      console.error("award_badge error:", error);
      return false;
    }
    const unlocked = data === true;
    if (unlocked && meta) {
      toast(`${meta.icon} Conquista desbloqueada!`, {
        description: meta.title,
      });
    }
    return unlocked;
  } catch (e) {
    console.error(e);
    return false;
  }
}

/* ─── Contextual checkers ─── */

export async function checkStreakBadges(streak: number) {
  if (streak >= 100) await awardBadge("streak_100", { title: "100 dias seguidos", icon: "💎" });
  if (streak >= 30) await awardBadge("streak_30", { title: "30 dias seguidos", icon: "⚡" });
  if (streak >= 7) await awardBadge("streak_7", { title: "7 dias seguidos", icon: "🔥" });
}

export async function checkLessonBadges(params: {
  userId: string;
  justCompletedLessonId: string;
  currentLevel: string;
}) {
  // Primeira lição
  await awardBadge("primeira_licao", { title: "Primeira lição", icon: "🎯" });

  // Tema (nível CEFR) completo
  const lessonsAtLevel = getLessonsByLevel(params.currentLevel as any);
  if (lessonsAtLevel.length > 0) {
    const { data } = await (supabase as any)
      .from("lesson_progress")
      .select("lesson_id, completed")
      .eq("user_id", params.userId)
      .in("lesson_id", lessonsAtLevel.map((l) => l.id));
    const completed = new Set(
      ((data ?? []) as any[]).filter((p) => p.completed).map((p) => p.lesson_id)
    );
    completed.add(params.justCompletedLessonId);
    if (lessonsAtLevel.every((l) => completed.has(l.id))) {
      await awardBadge("tema_completo", { title: "Tema completo", icon: "🌟" });
    }
  }
}

export async function checkActivityBadges(params: {
  entregueEm: string | null;
  prazo: string | null;
}) {
  if (params.entregueEm && params.prazo) {
    if (new Date(params.entregueEm).getTime() < new Date(params.prazo).getTime()) {
      await awardBadge("entrega_antes_prazo", { title: "Adiantado", icon: "⏰" });
    }
  }
}

/** Verifica ranking top1 3 semanas consecutivas para o aluno logado. */
export async function checkRankingBadges(userId: string) {
  const semanaAtual = getSemanaInicio(); // segunda-feira desta semana (YYYY-MM-DD)
  const { data, error } = await supabase
    .from("ranking_semanal")
    .select("semana_inicio, posicao")
    .eq("aluno_id", userId)
    .order("semana_inicio", { ascending: false })
    .limit(6);
  if (error || !data) return;

  // Constrói set das semanas em que ficou em 1º
  const top1Weeks = new Set(
    data.filter((r: any) => r.posicao === 1).map((r: any) => r.semana_inicio as string)
  );
  // Últimas 3 semanas consecutivas: atual, atual-7, atual-14
  const base = new Date(semanaAtual + "T00:00:00");
  const needed: string[] = [];
  for (let i = 0; i < 3; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() - i * 7);
    needed.push(d.toISOString().split("T")[0]);
  }
  if (needed.every((w) => top1Weeks.has(w))) {
    await awardBadge("ranking_top1_3sem", { title: "Tricampeão", icon: "👑" });
  }
}

/** Fetch catalog + user's earned badges. */
export async function fetchBadges(userId: string) {
  const [catRes, userRes] = await Promise.all([
    (supabase as any).from("badges").select("*").order("created_at"),
    (supabase as any).from("user_badges").select("badge_id, earned_at").eq("user_id", userId),
  ]);
  const catalog = (catRes.data ?? []) as any[];
  const earned = new Map<string, string>(
    ((userRes.data ?? []) as any[]).map((u) => [u.badge_id, u.earned_at])
  );
  return catalog.map((b) => ({
    ...b,
    earned: earned.has(b.id),
    earned_at: earned.get(b.id) ?? null,
  }));
}

// keep `lessons` referenced to avoid tree-shake removal in some tools
export const _lessonsCount = lessons.length;