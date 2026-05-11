
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS current_level text NOT NULL DEFAULT 'A1';

ALTER TABLE public.turmas
  ADD COLUMN IF NOT EXISTS base_level text NOT NULL DEFAULT 'A1';

-- Update handle_new_user to inherit base_level from the student's turma
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_role text;
  v_status text;
  v_turma uuid;
  v_nome text;
  v_level text := 'A1';
BEGIN
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'aluno');
  v_nome := COALESCE(NEW.raw_user_meta_data->>'nome', NEW.raw_user_meta_data->>'full_name', '');

  IF v_role = 'professor' THEN
    v_status := 'pending';
    v_turma := NULL;
  ELSE
    v_status := 'active';
    BEGIN
      v_turma := NULLIF(NEW.raw_user_meta_data->>'turma_id', '')::uuid;
    EXCEPTION WHEN others THEN
      v_turma := NULL;
    END;
    IF v_turma IS NOT NULL THEN
      SELECT COALESCE(base_level, 'A1') INTO v_level FROM public.turmas WHERE id = v_turma;
    END IF;
  END IF;

  INSERT INTO public.profiles (id, nome, role, status, turma_id, current_level)
  VALUES (NEW.id, v_nome, v_role, v_status, v_turma, COALESCE(v_level, 'A1'));

  RETURN NEW;
END;
$$;

-- Block client-side changes to current_level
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
  IF NEW.current_level IS DISTINCT FROM OLD.current_level THEN
    RAISE EXCEPTION 'O nível do aluno só pode ser alterado via funções do servidor';
  END IF;
  RETURN NEW;
END;
$$;

-- Promote student to next CEFR level. Returns the new level (or NULL if max reached).
CREATE OR REPLACE FUNCTION public.subir_nivel_aluno()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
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

  UPDATE public.profiles SET current_level = v_next WHERE id = v_user;
  RETURN v_next;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.subir_nivel_aluno() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.subir_nivel_aluno() TO authenticated;
