ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;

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
  v_level text := 'A1';
  v_must_change boolean := false;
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
    v_must_change := COALESCE((NEW.raw_user_meta_data->>'must_change_password')::boolean, false);
  END IF;

  INSERT INTO public.profiles (id, nome, role, status, turma_id, current_level, must_change_password)
  VALUES (NEW.id, v_nome, v_role, v_status, v_turma, COALESCE(v_level, 'A1'), v_must_change);

  RETURN NEW;
END;
$function$;

CREATE POLICY "Users can clear their own must_change_password"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());