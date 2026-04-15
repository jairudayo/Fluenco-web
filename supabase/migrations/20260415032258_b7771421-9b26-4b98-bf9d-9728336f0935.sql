create or replace function public.incrementar_francs(aluno_id uuid, quantidade integer)
returns void as $$
  update profiles
  set francs = francs + quantidade
  where id = aluno_id;
$$ language sql security definer set search_path = public;