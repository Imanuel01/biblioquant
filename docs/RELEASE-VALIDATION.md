# Validação da candidata 1.3.0

Registre data, versão/commit, ambiente, navegador, resultado observado e evidência para cada caso. Não marque aprovação sem execução. Utilize contas de teste e o arquivo `examples/exemplo.ris`; não utilize dados reais de participantes nesta etapa.

| ID | Procedimento | Resultado esperado |
|---|---|---|
| E01 | Abrir / sem sessão | Login obrigatório |
| E02 | Cadastrar e autenticar duas contas | Acesso individual, sem compartilhar projetos |
| E03 | Criar projeto e preencher pergunta e bases | Campos e navegação válidos |
| E04 | Gerar conceitos e termos por IA | Sugestões editáveis; uso registrado |
| E05 | Fazer seis solicitações válidas em 60 s, partindo de cota livre | Sexta bloqueada; contador reflete uso |
| E06 | Solicitar IA sem sessão | HTTP 401 para pedido válido; sem reserva |
| E07 | Conferir strings para as três bases | OR interno, AND entre conceitos; omissões informadas |
| E08 | Anotar contagens e exportar Excel | Zero distinto de ausência; texto e números corretos |
| E09 | Importar RIS de exemplo e repetir importação | Registros únicos estáveis; duplicatas aumentam |
| E10 | Importar RIS com e sem título | Aviso de descartados; sem registros inválidos nos indicadores |
| E11 | Conferir indicadores com contagem manual e CSV | Valores conferem com registros únicos; campos ausentes excluídos |
| E12 | Reabrir o mesmo projeto em outro navegador | Dados e etapa recuperados da nuvem |
| E13 | Editar a mesma revisão em duas abas | Conflito informado, sem sobrescrita automática |
| E14 | Simular falha de rede e recuperar rascunho | Falha indicada; exportação/recuperação sem sobrescrever |
| E15 | Renomear e excluir projeto de teste; sair e entrar | Operações persistidas e isolamento preservado |
| E16 | Conferir 390 px, 768 px e desktop | Navegação utilizável, sem sobreposição impeditiva |
| E17 | Navegar com teclado | Foco e controles acessíveis |
| E18 | Validar deployment HTTPS e logs sem segredos | Rotas e variáveis corretas |

## Gates

- Lint, teste, build, auditoria npm e CI aprovados.
- Testes SQL em ambiente de teste isolado: `supabase/tests/ownership.sql`, `supabase/tests/ai_quotas.sql`; executar transacionalmente com rollback.
- Teste global e concorrente de cotas em ambiente isolado, nunca esgotar a cota de produção.
- Revisão administrativa: participantes conhecidos, consentimento, finalidade e retenção definidas, canal de exclusão de dados, orçamento e alerta do provedor.
- Registrar limitações: busca manual, filtros e contagens externos, deduplicação exata/heurística limitada, ausência de confirmação de email, ausência de sincronização em tempo real.

A aprovação unitária não substitui testes de navegador, avaliação de usabilidade ou validação científica. A versão não deve ser declarada pronta para a coleta antes dos gates.
