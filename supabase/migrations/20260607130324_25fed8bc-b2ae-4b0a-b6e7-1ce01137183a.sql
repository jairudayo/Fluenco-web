-- Allow trusted SECURITY DEFINER functions to update guarded profile columns
-- (francs, streak, current_level, etc.) which they legitimately need to do.
-- They signal trust via a transaction-local GUC that clients cannot set through PostgREST.

CREATE OR REPLACE FUNCTION public.profiles_prevent_privileged_changes()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Allow direct dashboard / service_role / scripts without a JWT
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Allow trusted server-side functions that explicitly opted in
  IF current_setting('app.bypass_profile_guard', true) = '1' THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Não é permitido alterar o papel do usuário';
  END IF;

  IF NEW.turma_id IS DISTINCT FROM OLD.turma_id THEN
    RAISE EXCEPTION 'Não é permitido alterar a turma do usuário';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     AND public.get_user_role(auth.uid()) <> 'admin' THEN
    RAISE EXCEPTION 'Não é permitido alterar o status do usuário';
  END IF;

  IF NEW.francs IS DISTINCT FROM OLD.francs THEN
    RAISE EXCEPTION 'Francs só podem ser alterados via funções do servidor';
  END IF;

  IF NEW.streak IS DISTINCT FROM OLD.streak THEN
    RAISE EXCEPTION 'Streak só pode ser alterado via funções do servidor';
  END IF;

  IF NEW.protecoes_streak IS DISTINCT FROM OLD.protecoes_streak THEN
    RAISE EXCEPTION 'Proteções de streak só podem ser alteradas via funções do servidor';
  END IF;

  IF NEW.current_level IS DISTINCT FROM OLD.current_level THEN
    RAISE EXCEPTION 'O nível do aluno só pode ser alterado via funções do servidor';
  END IF;

  RETURN NEW;
END;
$function$;

-- incrementar_francs: enable bypass while awarding francs
CREATE OR REPLACE FUNCTION public.incrementar_francs(aluno_id uuid, quantidade integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM set_config('app.bypass_profile_guard', '1', true);
  UPDATE profiles
  SET francs = francs + quantidade
  WHERE id = aluno_id;
END;
$function$;

-- subir_nivel_aluno: enable bypass while changing level
CREATE OR REPLACE FUNCTION public.subir_nivel_aluno()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_current text;
  v_next text;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;

  SELECT current_level INTO v_current FROM public.profiles WHERE id = v_user;
  IF v_current IS NULL THEN
    RETURN NULL;
  END IF;

  v_next := CASE v_current
    WHEN 'A1' THEN 'A2'
    WHEN 'A2' THEN 'B1'
    WHEN 'B1' THEN 'B2'
    WHEN 'B2' THEN 'C1'
    WHEN 'C1' THEN 'C2'
    ELSE NULL
  END;

  IF v_next IS NULL THEN
    RETURN NULL;
  END IF;

  PERFORM set_config('app.bypass_profile_guard', '1', true);
  UPDATE public.profiles SET current_level = v_next WHERE id = v_user;
  RETURN v_next;
END;
$function$;

-- submeter_atividade: enable bypass before awarding francs
CREATE OR REPLACE FUNCTION public.submeter_atividade(p_atividade_id uuid, p_respostas jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  -- Award francs (bypass profile guard for this trusted server function)
  PERFORM set_config('app.bypass_profile_guard', '1', true);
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
$function$;