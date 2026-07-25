
-- Catálogo de badges
CREATE TABLE public.badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  criteria_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.badges TO authenticated;
GRANT ALL ON public.badges TO service_role;

ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Badges são legíveis por usuários autenticados"
ON public.badges FOR SELECT TO authenticated USING (true);

-- Conquistas de cada aluno
CREATE TABLE public.user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id uuid NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_id)
);

CREATE INDEX idx_user_badges_user ON public.user_badges(user_id);

GRANT SELECT ON public.user_badges TO authenticated;
GRANT ALL ON public.user_badges TO service_role;

ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Aluno vê suas próprias conquistas"
ON public.user_badges FOR SELECT TO authenticated
USING (auth.uid() = user_id);

-- Não damos policy de INSERT/UPDATE/DELETE: só o servidor via função SECURITY DEFINER concede.

-- Função para conceder um badge de forma idempotente
CREATE OR REPLACE FUNCTION public.award_badge(p_code text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_badge_id uuid;
  v_inserted boolean := false;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;

  SELECT id INTO v_badge_id FROM public.badges WHERE code = p_code;
  IF v_badge_id IS NULL THEN
    RETURN false;
  END IF;

  INSERT INTO public.user_badges (user_id, badge_id)
  VALUES (v_user, v_badge_id)
  ON CONFLICT (user_id, badge_id) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN v_inserted;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.award_badge(text) FROM public;
GRANT EXECUTE ON FUNCTION public.award_badge(text) TO authenticated;

-- Catálogo inicial
INSERT INTO public.badges (code, title, description, icon, criteria_type) VALUES
  ('primeira_licao', 'Primeira lição', 'Concluiu sua primeira lição situacional.', '🎯', 'lesson_completed'),
  ('streak_7', '7 dias seguidos', 'Manteve o streak por 7 dias.', '🔥', 'streak'),
  ('streak_30', '30 dias seguidos', 'Manteve o streak por 30 dias.', '⚡', 'streak'),
  ('streak_100', '100 dias seguidos', 'Manteve o streak por 100 dias.', '💎', 'streak'),
  ('tema_completo', 'Tema completo', 'Completou todos os cenários de um nível CEFR.', '🌟', 'level_completed'),
  ('ranking_top1_3sem', 'Tricampeão', 'Ficou em 1º no ranking da turma por 3 semanas consecutivas.', '👑', 'ranking'),
  ('entrega_antes_prazo', 'Adiantado', 'Entregou uma atividade antes do prazo.', '⏰', 'activity_submitted');
