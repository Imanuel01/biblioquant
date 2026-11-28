# Infraestrutura de persistência acadêmica

Migração inicial aplicada ao projeto biblioquant (São Paulo): `20261128132903_initial_academic_workspace`. O arquivo versionado reproduz a migração remota; não executar novamente no mesmo banco.

## Modelo

- `auth.users`: contas gerenciadas pelo Supabase Auth.
- `profiles`: perfil privado vinculado ao usuário.
- `projects`: múltiplos projetos por proprietário, título, pergunta, etapas 0–4 e conteúdo científico em JSONB. O payload contém sources, concepts, searchesConfirmed, records, importedFiles, aiLog e hitCounts. Título e pergunta ficam em colunas próprias.
- `revision` e `updated_at` são campos de infraestrutura: ainda não há incremento automático nem controle de concorrência implementado.

RLS limita leitura e escrita ao proprietário autenticado; anon não recebe privilégios. A validação SQL do JSONB verifica apenas a estrutura superficial, não substitui a validação Zod da aplicação. Não há sincronização de projetos nem cadastro automático de perfis nesta etapa. O aplicativo continua usando localStorage e a API de IA ainda não exige login. Não publicar a infraestrutura como se fosse autenticação completa.

## Verificação

O script `supabase/tests/ownership.sql` foi executado remotamente com sucesso em transação revertida. Reexecutar somente em banco de teste administrativo. Security Advisor sem alertas; Performance Advisor sinalizou índice novo sem uso. Os testes não substituem testes de autenticação HTTP, recuperação de senha ou concorrência.

## Próxima etapa

Instalar dependências Supabase com versões fixadas, configurar integração SSR, login e cadastro e validar sessões. Usar somente chave publicável no frontend. Nunca versionar `.env.local`, senha do banco ou service_role. Antes de sincronizar projetos, implementar validação de payload e atualização condicional por revisão, migração explícita de dados locais e proteção da API de IA.
