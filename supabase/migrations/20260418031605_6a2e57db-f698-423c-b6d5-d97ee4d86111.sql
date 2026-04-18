-- ============== RANKING SEMANAL ==============
CREATE TABLE public.ranking_semanal (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  turma_id uuid NOT NULL REFERENCES public.turmas(id) ON DELETE CASCADE,
  semana_inicio date NOT NULL,
  pontos integer NOT NULL DEFAULT 0,
  posicao integer,
  UNIQUE(aluno_id, semana_inicio)
);

CREATE INDEX idx_ranking_semanal_turma_semana ON public.ranking_semanal(turma_id, semana_inicio);
CREATE INDEX idx_ranking_semanal_aluno ON public.ranking_semanal(aluno_id);

ALTER TABLE public.ranking_semanal ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Alunos veem ranking da própria turma"
ON public.ranking_semanal FOR SELECT
TO authenticated
USING (turma_id = public.get_user_turma(auth.uid()));

CREATE POLICY "Aluno gerencia próprio ranking"
ON public.ranking_semanal FOR ALL
TO authenticated
USING (aluno_id = auth.uid())
WITH CHECK (aluno_id = auth.uid());

-- Função: registrar pontos na semana atual (segunda como início)
CREATE OR REPLACE FUNCTION public.registrar_pontos_ranking(
  p_aluno_id uuid,
  p_turma_id uuid,
  p_pontos integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_semana_inicio date;
BEGIN
  v_semana_inicio := date_trunc('week', CURRENT_DATE)::date;

  INSERT INTO public.ranking_semanal (aluno_id, turma_id, semana_inicio, pontos)
  VALUES (p_aluno_id, p_turma_id, v_semana_inicio, p_pontos)
  ON CONFLICT (aluno_id, semana_inicio)
  DO UPDATE SET pontos = ranking_semanal.pontos + p_pontos;
END;
$$;

-- Função: recalcular posições da semana atual
CREATE OR REPLACE FUNCTION public.atualizar_posicoes_ranking(p_turma_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_semana_inicio date;
BEGIN
  v_semana_inicio := date_trunc('week', CURRENT_DATE)::date;

  UPDATE public.ranking_semanal r
  SET posicao = sub.nova_posicao
  FROM (
    SELECT id, ROW_NUMBER() OVER (ORDER BY pontos DESC, aluno_id) as nova_posicao
    FROM public.ranking_semanal
    WHERE turma_id = p_turma_id AND semana_inicio = v_semana_inicio
  ) sub
  WHERE r.id = sub.id;
END;
$$;

-- ============== PROFILES — colunas de cosméticos ==============
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS protecoes_streak integer NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_equipado text NOT NULL DEFAULT '🧑‍🎓';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS moldura_equipada text NOT NULL DEFAULT 'default';

-- ============== LOJA ==============
CREATE TABLE public.loja_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  descricao text,
  tipo text NOT NULL,
  preco integer NOT NULL,
  preview text NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  ordem integer NOT NULL
);

CREATE TABLE public.aluno_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.loja_itens(id) ON DELETE CASCADE,
  comprado_em timestamptz NOT NULL DEFAULT now(),
  ativo boolean NOT NULL DEFAULT false,
  UNIQUE(aluno_id, item_id)
);

CREATE INDEX idx_aluno_itens_aluno ON public.aluno_itens(aluno_id);

ALTER TABLE public.loja_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aluno_itens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Itens visíveis para autenticados"
ON public.loja_itens FOR SELECT
TO authenticated
USING (ativo = true);

CREATE POLICY "Professores gerenciam loja"
ON public.loja_itens FOR ALL
TO authenticated
USING (public.get_user_role(auth.uid()) = 'professor')
WITH CHECK (public.get_user_role(auth.uid()) = 'professor');

CREATE POLICY "Aluno gerencia próprios itens"
ON public.aluno_itens FOR ALL
TO authenticated
USING (aluno_id = auth.uid())
WITH CHECK (aluno_id = auth.uid());

-- Seed inicial da loja
INSERT INTO public.loja_itens (nome, descricao, tipo, preco, preview, ativo, ordem) VALUES
('Avatar Artista', 'Um estudante apaixonado por arte', 'avatar', 50, '🧑‍🎨', true, 1),
('Avatar Cientista', 'Um estudante curioso e analítico', 'avatar', 50, '🧑‍🔬', true, 2),
('Avatar Músico', 'Um estudante com talento musical', 'avatar', 50, '🧑‍🎤', true, 3),
('Avatar Chef', 'Um estudante que ama culinária francesa', 'avatar', 80, '🧑‍🍳', true, 4),
('Avatar Astronauta', 'Para os que miram alto', 'avatar', 120, '🧑‍🚀', true, 5),
('Moldura Dourada', 'Uma borda elegante em dourado', 'moldura', 100, 'gold', true, 6),
('Moldura Azul Royal', 'A cor oficial do Fluenco', 'moldura', 100, 'royal', true, 7),
('Moldura Arco-íris', 'Colorida e vibrante', 'moldura', 150, 'rainbow', true, 8),
('Proteção de Streak', 'Protege seu streak por 1 dia sem acessar', 'protecao_streak', 30, '🛡️', true, 9);