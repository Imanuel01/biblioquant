# Instalação e publicação

Use Node.js 22 como referência e `npm ci` para instalar o lockfile. Em desenvolvimento, `npm run dev`; em produção, `npm run build` e `npm run start`. A hospedagem deve suportar rotas de servidor Next.js; exportação exclusivamente estática não atende as rotas `/api/suggest`, `/api/ai/usage` e `/api/auth/status`.

Configure as quatro variáveis necessárias no painel da Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` e `OPENAI_API_KEY` (as duas últimas nunca com prefixo NEXT_PUBLIC). Configure `OPENAI_MODEL` se necessário; use um modelo disponível na sua conta. Verifique as três migrações listadas em [SUPABASE.md](SUPABASE.md), sem reaplicar as já registradas. Em Supabase Auth, ajuste Site URL e URLs permitidas à URL HTTPS do deployment; mantenha a configuração de confirmação de e-mail decidida para a avaliação. Sem chave, o assistente de IA não funciona; o restante do fluxo é manual. Use HTTPS. Configure orçamento e alertas no provedor, e limite acesso à aplicação/API se utilizar chave própria. O controle persistente de cotas não é teto financeiro. Confira que previews com segredos e acesso ao banco de produção não estão expostos a pessoas não autorizadas.

## Fluxo de versões

Crie branch de trabalho a partir de develop sincronizada com main; execute verificações, abra PR para develop, valide preview e abra PR de develop para main. Confirme a execução e o deploy antes de criar uma tag anotada na main atualizada. A partir da v1.1.0, mantenha a versão de package.json e package-lock.json alinhada à tag de release.

O GitHub Actions verifica o código em pushes e PRs, não publica automaticamente a aplicação. A hospedagem e a configuração de proteção de branches são externas a este repositório. Verifique os logs e cabeçalhos no ambiente real. Em caso de regressão, use rollback da hospedagem ou reverta o commit via PR; preserve o histórico e não reescreva tags publicadas.
