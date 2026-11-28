# Infraestrutura de autenticação SSR

Configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` em `.env.local` e na hospedagem. Nunca use chaves privadas nessas variáveis. O cliente privilegiado de cotas usa `SUPABASE_SECRET_KEY` exclusivamente no servidor.

Os clientes de navegador e servidor são separados. `src/lib/supabase/session.ts` atualiza cookies pelo proxy com `getClaims`, preservando cabeçalhos de cache. A autorização no servidor usa `auth.getUser()`; não usa `getSession()` como prova de identidade. A página `/` é protegida e `/dashboard` redireciona para a ferramenta. As rotas `/api/suggest` e `/api/ai/usage` também verificam o usuário. RLS protege os projetos no acesso pelo navegador.

`GET /api/auth/status` informa configuração e autenticação; `configured=true` não comprova conectividade nem validade da chave. Sem sessão, espera-se `authenticated=false`; sem configuração válida, HTTP 503. Verifique login, logout, expiração da sessão e isolamento entre contas. Consulte [login e cadastro](AUTH-PAGES.md), [persistência](CLOUD-PERSISTENCE.md) e [validação](RELEASE-VALIDATION.md).
