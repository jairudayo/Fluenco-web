import { supabase } from "@/integrations/supabase/client";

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
}): Promise<{ streak: number; ultimo_acesso: string } | null> {
  const hoje = new Date().toISOString().split("T")[0];
  if (profile.ultimo_acesso === hoje) return null;

  const ontem = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  const novoStreak = profile.ultimo_acesso === ontem ? profile.streak + 1 : 1;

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
