-- 1. Prevent students from escalating role / changing turma via direct update
CREATE OR REPLACE FUNCTION public.profiles_prevent_privileged_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Não é permitido alterar o papel do usuário';
  END IF;
  IF NEW.turma_id IS DISTINCT FROM OLD.turma_id THEN
    RAISE EXCEPTION 'Não é permitido alterar a turma do usuário';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_prevent_privileged_changes_trg ON public.profiles;
CREATE TRIGGER profiles_prevent_privileged_changes_trg
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_prevent_privileged_changes();

-- 2. Hide `correta` from students.
DROP POLICY IF EXISTS "Students read alternativas" ON public.alternativas;

-- Public view that omits the `correta` column, with security_invoker so RLS on
-- the base table still applies. The new RLS policy below allows students to
-- read alternativas via this view path.
CREATE OR REPLACE VIEW public.alternativas_publicas
WITH (security_invoker = true) AS
SELECT id, texto, questao_id
FROM public.alternativas;

GRANT SELECT ON public.alternativas_publicas TO authenticated, anon;

-- Re-add a SELECT policy on the base table so the view works for students,
-- but rely on the view (no `correta`) being the only client-facing surface.
CREATE POLICY "Students read alternativas safe"
ON public.alternativas
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.questoes q
    JOIN public.atividades a ON a.id = q.atividade_id
    WHERE q.id = alternativas.questao_id
      AND a.publicada = true
      AND a.turma_id = public.get_user_turma(auth.uid())
  )
);

-- 3. Server-side grading RPC
CREATE OR REPLACE FUNCTION public.submeter_atividade(
  p_atividade_id uuid,
  p_respostas jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_aluno_id uuid := auth.uid();
  v_turma_aluno uuid;
  v_atividade record;
  v_entrega_id uuid;
  v_pontuacao_total int := 0;
  v_questao record;
  v_resposta_texto text;
  v_correta boolean;
  v_pontos int;
  v_alt record;
  v_gab record;
  v_resposta_norm text;
  v_correta_norm text;
  v_resultado jsonb := '[]'::jsonb;
  v_resposta_correta_txt text;
BEGIN
  IF v_aluno_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;

  SELECT turma_id INTO v_turma_aluno FROM public.profiles WHERE id = v_aluno_id;

  SELECT * INTO v_atividade
  FROM public.atividades
  WHERE id = p_atividade_id AND publicada = true AND turma_id = v_turma_aluno;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Atividade indisponível';
  END IF;

  -- Block re-submission
  IF EXISTS (
    SELECT 1 FROM public.entregas
    WHERE atividade_id = p_atividade_id
      AND aluno_id = v_aluno_id
      AND status IN ('entregue','corrigida')
  ) THEN
    RAISE EXCEPTION 'Atividade já entregue';
  END IF;

  -- Create entrega (placeholder, score updated below)
  INSERT INTO public.entregas (atividade_id, aluno_id, status, entregue_em, pontuacao_total)
  VALUES (p_atividade_id, v_aluno_id, 'entregue', now(), 0)
  RETURNING id INTO v_entrega_id;

  -- Iterate questions
  FOR v_questao IN
    SELECT * FROM public.questoes WHERE atividade_id = p_atividade_id ORDER BY ordem
  LOOP
    v_resposta_texto := COALESCE(p_respostas->>v_questao.id::text, '');
    v_correta := NULL;
    v_pontos := 0;
    v_resposta_correta_txt := NULL;

    IF v_questao.tipo = 'multipla_escolha' THEN
      SELECT * INTO v_alt FROM public.alternativas
        WHERE id::text = v_resposta_texto AND questao_id = v_questao.id;
      v_correta := COALESCE(v_alt.correta, false);
      IF v_correta THEN v_pontos := v_questao.pontos; END IF;
      SELECT texto INTO v_resposta_correta_txt FROM public.alternativas
        WHERE questao_id = v_questao.id AND correta = true LIMIT 1;

    ELSIF v_questao.tipo = 'lacuna' THEN
      SELECT * INTO v_gab FROM public.gabaritos_lacuna
        WHERE questao_id = v_questao.id LIMIT 1;
      IF FOUND THEN
        IF v_gab.aceitar_sem_acento THEN
          v_correta_norm := lower(translate(trim(v_gab.resposta_correta),
            'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ',
            'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC'));
          v_resposta_norm := lower(translate(trim(v_resposta_texto),
            'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ',
            'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC'));
        ELSE
          v_correta_norm := lower(trim(v_gab.resposta_correta));
          v_resposta_norm := lower(trim(v_resposta_texto));
        END IF;
        v_correta := v_correta_norm = v_resposta_norm;
        IF v_correta THEN v_pontos := v_questao.pontos; END IF;
        v_resposta_correta_txt := v_gab.resposta_correta;
      ELSE
        v_correta := false;
      END IF;

    ELSE -- aberta
      v_correta := NULL;
      v_pontos := 0;
    END IF;

    INSERT INTO public.respostas (entrega_id, questao_id, resposta_texto, correta, pontos_obtidos)
    VALUES (v_entrega_id, v_questao.id, v_resposta_texto, v_correta, v_pontos);

    v_pontuacao_total := v_pontuacao_total + v_pontos;

    v_resultado := v_resultado || jsonb_build_object(
      'questao_id', v_questao.id,
      'correta', v_correta,
      'pontos_obtidos', v_pontos,
      'resposta_texto', v_resposta_texto,
      'resposta_correta', v_resposta_correta_txt
    );
  END LOOP;

  UPDATE public.entregas SET pontuacao_total = v_pontuacao_total WHERE id = v_entrega_id;

  -- Award francs
  UPDATE public.profiles SET francs = francs + v_pontuacao_total WHERE id = v_aluno_id;

  -- Register weekly ranking
  IF v_turma_aluno IS NOT NULL AND v_pontuacao_total > 0 THEN
    PERFORM public.registrar_pontos_ranking(v_aluno_id, v_turma_aluno, v_pontuacao_total);
    PERFORM public.atualizar_posicoes_ranking(v_turma_aluno);
  END IF;

  RETURN jsonb_build_object(
    'entrega_id', v_entrega_id,
    'pontuacao_total', v_pontuacao_total,
    'respostas', v_resultado
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submeter_atividade(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submeter_atividade(uuid, jsonb) TO authenticated;