# Infraestrutura Supabase — v1.3.0

O projeto acadêmico utiliza Supabase Auth e PostgreSQL. As três migrações versionadas abaixo foram aplicadas ao projeto de desenvolvimento hospedado durante o trabalho; confirme o histórico no ambiente de destino antes de aplicar somente as pendentes, em ordem.

| Migração | Finalidade |
|---|---|
| `20261128132903_initial_academic_workspace.sql` | Perfis, projetos e RLS por proprietário |
| `20261128151444_ai_request_quotas.sql` | Registro de tentativas e reserva transacional |
| `20261128163003_ai_usage_snapshot.sql` | Consulta de consumo com horário do PostgreSQL |

`auth.users` contém as contas; `profiles` e `projects` são privados por proprietário. Projetos armazenam título, pergunta, etapas, revisão, timestamps e payload JSONB. A revisão é incrementada pela aplicação nas escritas condicionais, não por gatilho automático. O JSONB tem validação estrutural no banco e validação Zod na aplicação. Os arquivos RIS originais não são armazenados.

`ai_request_usage` tem RLS sem políticas públicas intencionalmente. As funções `reserve_ai_request` e `get_ai_usage_snapshot` são SECURITY INVOKER, executáveis apenas por `service_role`; anon e authenticated não podem ler a tabela ou executar essas funções. O servidor deriva o UUID da sessão autenticada. Use a chave publicável no navegador e a chave secreta apenas no backend.

## Verificação

Execute `supabase/tests/ownership.sql` e `supabase/tests/ai_quotas.sql` em ambiente administrativo isolado, com rollback. Os testes anteriores de propriedade e cotas individuais foram realizados durante o desenvolvimento, mas não substituem uma nova verificação no ambiente final. Teste também a função de consulta, o limite global e concorrência. Não esgote cotas de produção.

A consulta ao Security Advisor realizada em 28/11/2026 apontou um aviso de proteção contra senhas vazadas desativada e um aviso informativo de RLS sem políticas na tabela de cotas; o Performance Advisor não apontou problemas naquela consulta. Reavalie antes da coleta. O cadastro sem confirmação de e-mail é uma limitação deliberada do contexto acadêmico, não prova de identidade. Consulte [segurança](../SECURITY.md) e [publicação](DEPLOYMENT.md).
