
-- ============================================================
-- 1. TABLES
-- ============================================================

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'aluno' CHECK (role IN ('professor', 'aluno', 'admin')),
  turma_id UUID,
  streak INTEGER NOT NULL DEFAULT 0,
  francs INTEGER NOT NULL DEFAULT 0,
  ultimo_acesso DATE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.turmas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  idioma TEXT NOT NULL DEFAULT 'frances',
  professor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
  ADD CONSTRAINT fk_profiles_turma FOREIGN KEY (turma_id) REFERENCES public.turmas(id) ON DELETE SET NULL;

CREATE TABLE public.atividades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  turma_id UUID NOT NULL REFERENCES public.turmas(id) ON DELETE CASCADE,
  professor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  prazo DATE NOT NULL,
  publicada BOOLEAN NOT NULL DEFAULT false,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.questoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  atividade_id UUID NOT NULL REFERENCES public.atividades(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('multipla_escolha', 'lacuna', 'aberta')),
  enunciado TEXT NOT NULL,
  ordem INTEGER NOT NULL,
  pontos INTEGER NOT NULL DEFAULT 10
);

CREATE TABLE public.alternativas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  questao_id UUID NOT NULL REFERENCES public.questoes(id) ON DELETE CASCADE,
  texto TEXT NOT NULL,
  correta BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE public.gabaritos_lacuna (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  questao_id UUID NOT NULL REFERENCES public.questoes(id) ON DELETE CASCADE,
  resposta_correta TEXT NOT NULL,
  aceitar_sem_acento BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE public.entregas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  atividade_id UUID NOT NULL REFERENCES public.atividades(id) ON DELETE CASCADE,
  aluno_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'entregue', 'corrigida')),
  pontuacao_total INTEGER,
  entregue_em TIMESTAMPTZ,
  UNIQUE(atividade_id, aluno_id)
);

CREATE TABLE public.respostas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entrega_id UUID NOT NULL REFERENCES public.entregas(id) ON DELETE CASCADE,
  questao_id UUID NOT NULL REFERENCES public.questoes(id) ON DELETE CASCADE,
  resposta_texto TEXT,
  correta BOOLEAN,
  pontos_obtidos INTEGER NOT NULL DEFAULT 0,
  feedback_professor TEXT,
  respondido_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.cenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT,
  ordem INTEGER NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE public.fases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cenario_id UUID NOT NULL REFERENCES public.cenarios(id) ON DELETE CASCADE,
  ordem INTEGER NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('dialogo', 'multipla_escolha', 'lacuna', 'desafio_final')),
  conteudo JSONB NOT NULL
);

CREATE TABLE public.progresso_aluno (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cenario_id UUID NOT NULL REFERENCES public.cenarios(id) ON DELETE CASCADE,
  ultima_fase_concluida INTEGER NOT NULL DEFAULT 0,
  concluido BOOLEAN NOT NULL DEFAULT false,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(aluno_id, cenario_id)
);

-- ============================================================
-- 2. INDEXES
-- ============================================================
CREATE INDEX idx_profiles_turma ON public.profiles(turma_id);
CREATE INDEX idx_turmas_professor ON public.turmas(professor_id);
CREATE INDEX idx_atividades_turma ON public.atividades(turma_id);
CREATE INDEX idx_atividades_professor ON public.atividades(professor_id);
CREATE INDEX idx_questoes_atividade ON public.questoes(atividade_id);
CREATE INDEX idx_alternativas_questao ON public.alternativas(questao_id);
CREATE INDEX idx_gabaritos_questao ON public.gabaritos_lacuna(questao_id);
CREATE INDEX idx_entregas_atividade ON public.entregas(atividade_id);
CREATE INDEX idx_entregas_aluno ON public.entregas(aluno_id);
CREATE INDEX idx_respostas_entrega ON public.respostas(entrega_id);
CREATE INDEX idx_respostas_questao ON public.respostas(questao_id);
CREATE INDEX idx_fases_cenario ON public.fases(cenario_id);
CREATE INDEX idx_progresso_aluno ON public.progresso_aluno(aluno_id);
CREATE INDEX idx_progresso_cenario ON public.progresso_aluno(cenario_id);

-- ============================================================
-- 3. HELPER FUNCTIONS FOR RLS
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS TEXT
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = _user_id;
$$;

CREATE OR REPLACE FUNCTION public.get_user_turma(_user_id UUID)
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT turma_id FROM public.profiles WHERE id = _user_id;
$$;

-- ============================================================
-- 4. RLS POLICIES
-- ============================================================

-- PROFILES
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Professors read turma profiles" ON public.profiles FOR SELECT
  USING (public.get_user_role(auth.uid()) = 'professor' AND turma_id IN (SELECT t.id FROM public.turmas t WHERE t.professor_id = auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- TURMAS
CREATE POLICY "Professors manage own turmas" ON public.turmas FOR ALL USING (professor_id = auth.uid());
CREATE POLICY "Students read own turma" ON public.turmas FOR SELECT USING (id = public.get_user_turma(auth.uid()));

-- ATIVIDADES
CREATE POLICY "Professors manage own atividades" ON public.atividades FOR ALL USING (professor_id = auth.uid());
CREATE POLICY "Students read turma atividades" ON public.atividades FOR SELECT
  USING (publicada = true AND turma_id = public.get_user_turma(auth.uid()));

-- QUESTOES
CREATE POLICY "Professors manage questoes" ON public.questoes FOR ALL
  USING (EXISTS (SELECT 1 FROM public.atividades a WHERE a.id = atividade_id AND a.professor_id = auth.uid()));
CREATE POLICY "Students read questoes" ON public.questoes FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.atividades a WHERE a.id = atividade_id AND a.publicada = true AND a.turma_id = public.get_user_turma(auth.uid())));

-- ALTERNATIVAS
CREATE POLICY "Professors manage alternativas" ON public.alternativas FOR ALL
  USING (EXISTS (SELECT 1 FROM public.questoes q JOIN public.atividades a ON a.id = q.atividade_id WHERE q.id = questao_id AND a.professor_id = auth.uid()));
CREATE POLICY "Students read alternativas" ON public.alternativas FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.questoes q JOIN public.atividades a ON a.id = q.atividade_id WHERE q.id = questao_id AND a.publicada = true AND a.turma_id = public.get_user_turma(auth.uid())));

-- GABARITOS_LACUNA (only professors)
CREATE POLICY "Professors manage gabaritos" ON public.gabaritos_lacuna FOR ALL
  USING (EXISTS (SELECT 1 FROM public.questoes q JOIN public.atividades a ON a.id = q.atividade_id WHERE q.id = questao_id AND a.professor_id = auth.uid()));

-- ENTREGAS
CREATE POLICY "Students manage own entregas" ON public.entregas FOR ALL USING (aluno_id = auth.uid());
CREATE POLICY "Professors read turma entregas" ON public.entregas FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.atividades a WHERE a.id = atividade_id AND a.professor_id = auth.uid()));
CREATE POLICY "Professors update turma entregas" ON public.entregas FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.atividades a WHERE a.id = atividade_id AND a.professor_id = auth.uid()));

-- RESPOSTAS
CREATE POLICY "Students manage own respostas" ON public.respostas FOR ALL
  USING (EXISTS (SELECT 1 FROM public.entregas e WHERE e.id = entrega_id AND e.aluno_id = auth.uid()));
CREATE POLICY "Professors read turma respostas" ON public.respostas FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.entregas e JOIN public.atividades a ON a.id = e.atividade_id WHERE e.id = entrega_id AND a.professor_id = auth.uid()));
CREATE POLICY "Professors update turma respostas" ON public.respostas FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.entregas e JOIN public.atividades a ON a.id = e.atividade_id WHERE e.id = entrega_id AND a.professor_id = auth.uid()));

-- CENARIOS (public read for authenticated)
CREATE POLICY "Authenticated read cenarios" ON public.cenarios FOR SELECT TO authenticated USING (ativo = true);
CREATE POLICY "Professors manage cenarios" ON public.cenarios FOR ALL USING (public.get_user_role(auth.uid()) = 'professor');

-- FASES
CREATE POLICY "Authenticated read fases" ON public.fases FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.cenarios c WHERE c.id = cenario_id AND c.ativo = true));
CREATE POLICY "Professors manage fases" ON public.fases FOR ALL USING (public.get_user_role(auth.uid()) = 'professor');

-- PROGRESSO_ALUNO
CREATE POLICY "Students manage own progresso" ON public.progresso_aluno FOR ALL USING (aluno_id = auth.uid());

-- ============================================================
-- 5. TRIGGERS
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'aluno')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.update_atualizado_em()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  NEW.atualizado_em = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_progresso_timestamp
  BEFORE UPDATE ON public.progresso_aluno
  FOR EACH ROW EXECUTE FUNCTION public.update_atualizado_em();

-- ============================================================
-- 6. SEED DATA (only tables without auth.users dependency)
-- ============================================================

INSERT INTO public.cenarios (id, slug, titulo, descricao, ordem) VALUES
  ('00000000-0000-0000-0000-000000000040', 'au-marche', 'Au marché', 'Negociar preços e comprar alimentos no mercado francês', 1),
  ('00000000-0000-0000-0000-000000000041', 'chez-le-medecin', 'Chez le médecin', 'Descrever sintomas e entender instruções médicas', 2);

INSERT INTO public.fases (cenario_id, ordem, tipo, conteudo) VALUES
  ('00000000-0000-0000-0000-000000000040', 1, 'dialogo', '{"frase": "Bonjour ! Je voudrais des pommes.", "contexto": "Você chega à barraca de frutas.", "opcoes": [{"texto": "Combien ça coûte ?", "correta": true}, {"texto": "Je suis fatigué.", "correta": false}, {"texto": "Où est la gare ?", "correta": false}]}'),
  ('00000000-0000-0000-0000-000000000040', 2, 'multipla_escolha', '{"frase": "Deux euros le kilo. Combien en voulez-vous ?", "contexto": "O vendedor informa o preço.", "opcoes": [{"texto": "Trois kilos, s''il vous plaît.", "correta": true}, {"texto": "Je n''aime pas les pommes.", "correta": false}, {"texto": "Il fait beau.", "correta": false}]}'),
  ('00000000-0000-0000-0000-000000000041', 1, 'dialogo', '{"frase": "Bonjour, qu''est-ce qui ne va pas ?", "contexto": "O médico pergunta o que há.", "opcoes": [{"texto": "J''ai mal à la tête.", "correta": true}, {"texto": "Je voudrais un café.", "correta": false}, {"texto": "Il pleut dehors.", "correta": false}]}'),
  ('00000000-0000-0000-0000-000000000041', 2, 'lacuna', '{"frase": "Depuis quand avez-vous mal ?", "contexto": "O médico quer saber há quanto tempo.", "resposta": "depuis trois jours", "aceitar_sem_acento": true}');
