-- Allow admin/service_role to bypass privileged changes trigger
-- so the Fluenco team can manually change profile status, role, etc.
-- in the Supabase Dashboard.
CREATE OR REPLACE FUNCTION public.profiles_prevent_privileged_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Bypass when there is no end-user JWT (dashboard / service_role / server scripts)
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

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
  IF NEW.current_level IS DISTINCT FROM OLD.current_level THEN
    RAISE EXCEPTION 'O nível do aluno só pode ser alterado via funções do servidor';
  END IF;
  RETURN NEW;
END;
$function$;