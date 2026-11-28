# Testes e qualidade — v1.3.0

Execute `npm ci`, `npm run lint`, `npm run test`, `npm run build`, `npm audit` e `npm audit --omit=dev`. O GitHub Actions executa as verificações em Node.js 22 sem credenciais reais; a auditoria CI usa nível moderate como limiar de falha.

| Arquivo em `src/lib` | Casos definidos |
|---|---:|
| bibliometrics.test.ts | 28 |
| ai.test.ts | 8 |
| storage.test.ts | 10 |
| request-security.test.ts | 6 |
| auth/validation.test.ts | 8 |
| supabase/config.test.ts | 6 |
| project-library.test.ts | 12 |
| cloud-projects.test.ts | 13 |
| ai-quota.test.ts | 13 |
| ai-usage.test.ts | 8 |
| combinations-docx.test.ts | 2 |
| **Total** | **114** |

A saída de terminal fornecida em 28/11/2026 para a candidata anterior confirmou 110/110, lint e build aprovados e zero vulnerabilidades reportadas por `npm audit`. Após os ajustes finais do contador e da exportação existem 114 casos definidos. Registre a execução integral na revisão final; o número de casos não comprova cobertura percentual nem ausência de vulnerabilidades.

Não existe suíte automatizada de navegador (E2E) nesta revisão. Os testes Vitest não substituem a execução do fluxo real, o isolamento entre sessões, os testes SQL ou a avaliação acadêmica. Utilize [RELEASE-VALIDATION.md](RELEASE-VALIDATION.md) e o [gabarito RIS](EXAMPLE-RIS.md). Registre commit, data, ambiente, entrada, resultado esperado, observado, status e evidências. Não versione dados de participantes ou credenciais.
