# signup-professor (Supabase Edge Function)

Resumo rápido
- Esta função cria contas de professores no Supabase e, por padrão, envia um link de confirmação por e‑mail.
- Adicione a variável de ambiente `SKIP_PROFESSOR_EMAIL_CONFIRMATION=true` para pular o envio do e‑mail e aprovar automaticamente o professor (útil para testes iniciais).

Variáveis de ambiente obrigatórias
- `SUPABASE_URL` – URL do seu projeto Supabase
- `SUPABASE_SERVICE_ROLE_KEY` – Service role key (privilegiada)
- `RESEND_API_KEY` – chave da API do Resend (apenas se não pular confirmação)
- `RESEND_FROM` – endereço "from" usado pelo Resend (apenas se não pular confirmação)

Variável para testes
- `SKIP_PROFESSOR_EMAIL_CONFIRMATION` – quando `true`, a função:
  - cria o usuário já marcado como confirmado no Auth;
  - faz um `upsert` na tabela `profiles` com `status: "active"` (liberando o acesso);
  - retorna `autoApproved: true` no corpo da resposta.
  - Atenção: usar apenas em ambientes de desenvolvimento/teste ou em lançamento interno.

Como aplicar (Supabase)
1. Abra o painel do Supabase > Functions > selecione `signup-professor`.
2. Em Settings / Environment variables, adicione/edite `SKIP_PROFESSOR_EMAIL_CONFIRMATION=true` e salve.
3. Faça deploy/atualize a função (se aplicável) ou reinicie a função pelo painel.

Como testar
- Pelo frontend: utilize o formulário de cadastro de professores (`pages/TeacherSignup.tsx`) e crie uma conta; se a flag estiver ativa a conta ficará aprovada automaticamente.
- Pelo painel do Supabase: você pode inspecionar a tabela `profiles` e checar o campo `status` para o id criado.

Exemplo de verificação rápida
- Após criar um professor com a flag ativa, verifique no Admin (frontend) em Professores que o novo registro aparece em "Aprovados".

Como reativar confirmação por e‑mail
1. Remova ou defina `SKIP_PROFESSOR_EMAIL_CONFIRMATION=false` nas variáveis de ambiente da função.
2. Volte a enviar/gerar links de confirmação normalmente — a função irá gerar o link e enviar por Resend.

Arquivos alterados
- `supabase/functions/signup-professor/index.ts` — adiciona leitura da flag e comportamento de upsert/auto‑aprovação.
- `src/pages/TeacherSignup.tsx` — trata o retorno `autoApproved` para mostrar mensagem diferente ao usuário.

Notas de segurança e recomendações
- Não deixe `SKIP_PROFESSOR_EMAIL_CONFIRMATION=true` em produção pública: usuários mal-intencionados poderiam criar contas sem verificação.
- Se usar em produção temporariamente, proteja o processo de criação (limites de taxa, somente pelo admin, etc.).

Precisa que eu adicione um exemplo de `env` local ou um script de deploy (Supabase CLI)?
