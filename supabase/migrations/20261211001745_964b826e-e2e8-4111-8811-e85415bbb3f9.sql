CREATE OR REPLACE VIEW public.alternativas_publicas
WITH (security_invoker = false) AS
SELECT al.id, al.texto, al.questao_id
FROM public.alternativas al
JOIN public.questoes q ON q.id = al.questao_id
JOIN public.atividades a ON a.id = q.atividade_id
WHERE auth.uid() IS NOT NULL
  AND (
    a.professor_id = auth.uid()
    OR (a.publicada = true AND a.turma_id = public.get_user_turma(auth.uid()))
  );

REVOKE ALL ON public.alternativas_publicas FROM anon, public;
GRANT SELECT ON public.alternativas_publicas TO authenticated;

REVOKE ALL ON public.alternativas FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alternativas TO authenticated;
GRANT ALL ON public.alternativas TO service_role;
REVOKE ALL ON public.gabaritos_lacuna FROM anon, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gabaritos_lacuna TO authenticated;
GRANT ALL ON public.gabaritos_lacuna TO service_role;