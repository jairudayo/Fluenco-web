
-- 1. Add status column
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

-- Existing rows already get 'active' by default. New professor signups will be set to 'pending' by the trigger.

-- 2. Update handle_new_user to:
--    - read role + turma_id + nome from raw_user_meta_data
--    - set status='pending' for professors, 'active' for alunos
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_role text;
  v_status text;
  v_turma uuid;
  v_nome text;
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
  END IF;

  INSERT INTO public.profiles (id, nome, role, status, turma_id)
  VALUES (NEW.id, v_nome, v_role, v_status, v_turma);

  RETURN NEW;
END;
$function$;

-- 3. Ensure trigger exists on auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Update prevent_privileged_changes to also block status self-changes
CREATE OR REPLACE FUNCTION public.profiles_prevent_privileged_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
  RETURN NEW;
END;
$function$;

-- Ensure trigger is attached
DROP TRIGGER IF EXISTS profiles_prevent_privileged_changes_trg ON public.profiles;
CREATE TRIGGER profiles_prevent_privileged_changes_trg
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_prevent_privileged_changes();
