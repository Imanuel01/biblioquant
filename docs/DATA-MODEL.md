# Modelo de dados e persistência

Tipos definidos em `src/lib/bibliometrics/types.ts` e `src/lib/ai.ts`.

| Entidade | Campos |
|---|---|
| Project | title, question, sources, concepts, searchesConfirmed, records, importedFiles, aiLog, hitCounts |
| Concept | id, label, terms, included (opcional, não utilizado na seleção atual) |
| BibliographicRecord | title, authors[], year, journal, keywords[], doi |
| AiRun | id, kind, input, summary, model, at, promptVersion |
| Combination | key, code, concepts |
| CombinationTable | sources, rows (code, names, isFinal, counts, queries) |

Sources: `wos`, `scopus`, `scienceDirect`, `pubmed`. Contagens são indexadas por `source|query`; zero é uma contagem válida, enquanto ausência é representada por null na tabela de exportação.

## Armazenamento atual

`public.projects` contém id, user_id, título, pergunta, payload JSONB, etapa atual, etapa alcançada, revisão e timestamps. `public.profiles` contém informações do perfil. `public.ai_request_usage` armazena identificador, usuário e instante de cada tentativa reservada. A tabela de projetos é a fonte principal; RLS restringe acesso ao proprietário.

Os snapshots pendentes e o projeto ativo usam sessionStorage por conta. Projetos locais da v1.2.3 podem ser copiados explicitamente, sem sobrescrever IDs existentes. Dados anônimos de versões mais antigas não são importados automaticamente. Consulte [persistência em nuvem](CLOUD-PERSISTENCE.md) e [cotas](AI-QUOTAS.md).

`parseSaved` valida a estrutura de projetos com Zod. Não há backup automático do navegador, merge de edições concorrentes, ou armazenamento de arquivos RIS originais.
