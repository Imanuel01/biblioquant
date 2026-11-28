# Workspace de pesquisa — v1.2.3

Após autenticação, `/` abre a interface original de cinco etapas. `/dashboard` redireciona para `/`. O servidor verifica a identidade com `auth.getUser()` a cada acesso à página protegida; o proxy atualiza cookies também em `/`.

A biblioteca permite criar, abrir, renomear e excluir projetos. O estado de cada projeto (incluindo etapa e progresso) é salvo automaticamente no localStorage com chave associada ao UUID do usuário autenticado. O logout tenta salvar o estado antes de encerrar a sessão local. A persistência em nuvem e o perfil editável são etapas futuras. O endpoint de IA continua sujeito aos controles existentes; a proteção específica da API será tratada em versão posterior.

## Limitações

- A separação por UUID evita misturar projetos na interface, mas não é um controle de acesso ao armazenamento do navegador. Não usar dados sensíveis em computadores compartilhados; o armazenamento local pode ser inspecionado ou apagado. Usar uma única aba por conta durante a avaliação, pois não há controle de concorrência entre abas.
- Os dados anteriores ao login (`biblioquant-guided-project-v1` e `biblioquant-projects-v1`) não são apagados nem importados automaticamente, pois não têm identificação de proprietário. Uma migração explícita pode ser feita depois, mediante identificação do titular.
- Dados corrompidos bloqueiam a restauração sem sobrescrever o armazenamento.

## Validação manual

1. Sem sessão, abrir `/` e verificar redirecionamento para `/login`.
2. Entrar ou cadastrar nova conta; verificar as cinco etapas originais.
3. Criar dois projetos, preencher campos distintos, alternar e recarregar; conferir campos e progresso.
4. Renomear um projeto, excluir outro mediante confirmação, verificar que os demais permanecem.
5. Sair, entrar em outra conta e confirmar que os projetos da primeira não aparecem na interface. Voltar à primeira conta e conferir a restauração.
6. Testar em tela estreita e verificar todas as etapas, importação RIS e exportação.
