import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const normalize = (s: string) =>
  s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export async function atualizarStreak(profile: {
  id: string;
  streak: number;
  ultimo_acesso: string | null;
  protecoes_streak?: number;
}): Promise<{ streak: number; ultimo_acesso: string; protecoes_streak?: number } | null> {
  const hoje = new Date().toISOString().split("T")[0];
  if (profile.ultimo_acesso === hoje) return null;

  const ontem = new Date(Date.now() - 86400000).toISOString().split("T")[0];

  // Manteve a sequência (ontem) → +1
  if (profile.ultimo_acesso === ontem) {
    const novoStreak = profile.streak + 1;
    const { error } = await supabase
      .from("profiles")
      .update({ streak: novoStreak, ultimo_acesso: hoje })
      .eq("id", profile.id);
    if (error) {
      console.error("Erro ao atualizar streak:", error);
      return null;
    }
    return { streak: novoStreak, ultimo_acesso: hoje };
  }

  // Streak seria zerado → checar proteção
  const protecoes = profile.protecoes_streak ?? 0;
  if (profile.ultimo_acesso && protecoes > 0) {
    const novasProtecoes = protecoes - 1;
    const { error } = await supabase
      .from("profiles")
      .update({
        protecoes_streak: novasProtecoes,
        ultimo_acesso: hoje,
      })
      .eq("id", profile.id);
    if (error) {
      console.error("Erro ao usar proteção de streak:", error);
      return null;
    }
    toast("🛡️ Sua proteção de streak foi usada automaticamente!");
    return { streak: profile.streak, ultimo_acesso: hoje, protecoes_streak: novasProtecoes };
  }

  // Sem proteção: zera para 1
  const { error } = await supabase
    .from("profiles")
    .update({ streak: 1, ultimo_acesso: hoje })
    .eq("id", profile.id);
  if (error) {
    console.error("Erro ao resetar streak:", error);
    return null;
  }
  return { streak: 1, ultimo_acesso: hoje };
}
