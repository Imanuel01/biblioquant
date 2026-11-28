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

Sources: `wos`, `scopus`, `scienceDirect`. Contagens são indexadas por `source|query`; zero é uma contagem válida, enquanto ausência é representada por null na tabela de exportação.

## Armazenamento

Chave atual: `biblioquant-guided-project-v1`. Valor JSON: `{ project, step, furthest }`, com etapas 0–4. A leitura prefere a chave atual e usa `biblioquant-projects-v1` como alternativa. No formato legado com items, restaura o item ativo ou o primeiro. A gravação bem-sucedida remove a chave antiga. Apenas um projeto é mantido; outros itens legados não são preservados pela migração.

`parseSaved` combina os dados com os valores iniciais, valida via Zod e limita os índices de navegação. Em falhas, retorna estado inicial e mensagem. O efeito de gravação pode sobrescrever dados inválidos; não existe recuperação automática. Faça backup das chaves via ferramentas do navegador antes de migrar ou iniciar novo projeto. LocalStorage não é criptografado, está sujeito a quota e pode ser apagado pelo navegador; não há sincronização ou backup remoto. O snapshot de servidor indefinido e a remontagem do componente após hidratação evitam divergência inicial de HTML.
