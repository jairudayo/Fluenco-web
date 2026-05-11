
-- 1) Remove student SELECT on alternativas base table
DROP POLICY IF EXISTS "Students read alternativas safe" ON public.alternativas;
REVOKE SELECT ON public.alternativas FROM anon, authenticated;

-- 2) Prevent students from changing economy fields directly
CREATE OR REPLACE FUNCTION public.profiles_prevent_privileged_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Não é permitido alterar o papel do usuário';
  END IF;
  IF NEW.turma_id IS DISTINCT FROM OLD.turma_id THEN
    RAISE EXCEPTION 'Não é permitido alterar a turma do usuário';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND public.get_user_role(auth.uid()) <> 'admin' THEN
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
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_prevent_privileged_changes_trg ON public.profiles;
CREATE TRIGGER profiles_prevent_privileged_changes_trg
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.profiles_prevent_privileged_changes();

-- 3) Restrict ranking_semanal to read-only for students
DROP POLICY IF EXISTS "Aluno gerencia próprio ranking" ON public.ranking_semanal;
-- The existing "Alunos veem ranking da própria turma" SELECT policy remains.

-- 4) Lock down internal SECURITY DEFINER functions from being callable by clients
REVOKE EXECUTE ON FUNCTION public.registrar_pontos_ranking(uuid, uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.atualizar_posicoes_ranking(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.incrementar_francs(uuid, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_user_turma(uuid) FROM PUBLIC, anon;

-- Keep submeter_atividade callable by authenticated students (needed by the app)
GRANT EXECUTE ON FUNCTION public.submeter_atividade(uuid, jsonb) TO authenticated;
