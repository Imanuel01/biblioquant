# Infraestrutura de autenticação SSR

Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY em .env.local e no ambiente de deploy. Nunca use chaves secretas ou service_role nessas variáveis.

Os clientes são separados entre navegador e servidor. O proxy atualiza cookies nas futuras rotas autenticadas, repassando os cabeçalhos de cache da biblioteca. O endpoint GET /api/auth/status informa se a configuração é sintaticamente válida e se existe um usuário verificado com getUser. Uma resposta configured=true não comprova conectividade nem validade da chave sem uma sessão real.

Nesta etapa não há proteção do workspace legado nem da API de IA. Não há migração de dados locais. O login real e a proteção das rotas serão implementados antes de disponibilizar o workspace multiusuário. Não use getSession como autorização no servidor. A tipagem do banco será gerada do schema remoto antes dos repositórios de dados.

Valide lint, testes e build. Com npm run dev, abra http://localhost:3000/api/auth/status. Sem login, espere configured=true e authenticated=false; sem configuração válida, espere HTTP 503. Teste de ponta a ponta depende da implementação de login.
