# Instalação e publicação

Use Node.js 22 como referência e `npm ci` para instalar o lockfile. Em desenvolvimento, `npm run dev`; em produção, `npm run build` e `npm run start`. A hospedagem deve suportar rotas de servidor Next.js; exportação exclusivamente estática não atende `/api/suggest`.

Configure variáveis de ambiente no painel da hospedagem, sem prefixo NEXT_PUBLIC para credenciais. Sem chave, o assistente de IA não funciona; o restante do fluxo é manual. Use HTTPS. Configure orçamento e alertas no provedor, e limite acesso à aplicação/API se utilizar chave própria. Não trate rate limiting em memória como teto financeiro.

## Fluxo de versões

Crie branch de trabalho a partir de develop sincronizada com main; execute verificações, abra PR para develop, valide preview e abra PR de develop para main. Confirme a execução e o deploy antes de criar uma tag anotada na main atualizada. A partir da v1.1.0, mantenha a versão de package.json e package-lock.json alinhada à tag de release.

O GitHub Actions verifica o código em pushes e PRs, não publica automaticamente a aplicação. A hospedagem e a configuração de proteção de branches são externas a este repositório. Verifique os logs e cabeçalhos no ambiente real. Em caso de regressão, use rollback da hospedagem ou reverta o commit via PR; preserve o histórico e não reescreva tags publicadas.
