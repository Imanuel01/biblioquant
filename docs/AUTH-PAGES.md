# Login e cadastro — v1.2.1 (em validação)

As rotas /login e /register utilizam o cliente SSR de navegador existente. Cadastro usa PKCE e confirmação de e-mail; /auth/callback troca o código pela sessão. Abra o link no mesmo navegador em que realizou o cadastro. Não há redirecionamento arbitrário. /dashboard verifica getUser no servidor e rejeita sessão anônima; o perfil é criado explicitamente pelo botão, sob RLS, sem sobrescrever perfil existente. Logout usa escopo local.

## Configuração

Em Authentication > URL Configuration, inclua http://localhost:3000/auth/callback e a URL HTTPS equivalente de produção. Ative confirmação de e-mail para o provedor Email. Configure Site URL de produção e SMTP antes de convidar participantes (o serviço padrão pode restringir destinatários e envios). Use o template padrão de confirmação com ConfirmationURL para PKCE. Não compartilhe senhas ou chaves privadas.

## Validação

- npm run lint; npm run test; npm run build; npm audit.
- Sem sessão, /dashboard redireciona a /login.
- Cadastro válido, confirmação no mesmo navegador, entrada no dashboard, criação do perfil, atualização da página, logout e nova entrada.
- Verificar /api/auth/status antes/depois do login e logout.
- Testar senhas divergentes, e-mail inválido, senha incorreta e tela móvel.
- Conferir o perfil em public.profiles; nenhum projeto local deve ser importado automaticamente.

## Limitações

A rota / e /api/suggest permanecem públicas nesta etapa. Não use a área local compartilhada para dados de múltiplos pesquisadores. Recuperação de senha, migração de dados, proteção obrigatória da ferramenta e cotas de IA são etapas posteriores. Não implantar para participantes antes dessas proteções. O dashboard é uma área inicial de validação, não o gerenciador final. O perfil é criado por ação explícita; não existe trigger privilegiado de cadastro.
