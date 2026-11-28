# Arquitetura

O BiblioQuant é uma aplicação Next.js (App Router) com interface React e TypeScript. O processamento bibliométrico e o estado do projeto ficam no navegador; a chamada à IA é intermediada pela rota de servidor `/api/suggest`.

```mermaid
flowchart TD
    U[Pesquisador] --> P[page.tsx]
    P --> C[Componentes das cinco etapas]
    P --> H[Hooks React]
    H --> B[Núcleo bibliométrico]
    H --> S[storage.ts]
    S --> L[(localStorage)]
    C --> A[ai-client.ts]
    A --> R[POST /api/suggest]
    R --> V[Validação e limites]
    V --> O[openai.server.ts]
    O --> E[API Responses do provedor]
```

## Organização

| Caminho | Responsabilidade |
|---|---|
| `src/app/page.tsx` | Composição, hidratação e integração do fluxo |
| `src/components/steps/` | Apresentação de Projeto, Busca, Bases, Importação e Resultados |
| `src/components/` | Matriz, assistentes, gráficos e elementos comuns |
| `src/hooks/useProject.ts` | Alterações do projeto, conceitos e importação |
| `src/hooks/useWizard.ts` | Navegação, validação e foco |
| `src/hooks/useProjectStorage.ts` | Leitura inicial e persistência |
| `src/hooks/useBibliometricResults.ts` | Indicadores derivados dos registros deduplicados |
| `src/lib/bibliometrics/` | Tipos, constantes, busca, combinações, RIS, deduplicação, indicadores e CSV |
| `src/lib/bibliometrics.ts` | Fachada de exportação para compatibilidade dos imports |
| `src/lib/combinations-xlsx.ts` | Geração do Excel no navegador |
| `src/lib/storage.ts` | Serialização, validação e migração |
| `src/lib/wizard.ts` | Definição das etapas |
| `src/lib/ai.ts` | Contratos Zod e higienização das sugestões |
| `src/lib/request-security.ts` | Limitação de requisições, origem e leitura do corpo |
| `src/styles/` | 16 módulos CSS importados por `globals.css` |

## Decisões e limites

Não há banco de dados remoto, autenticação ou integração automatizada com as bases científicas. O estado React é centralizado pelos hooks, não por uma biblioteca externa. O núcleo científico não depende da interface. As buscas são executadas manualmente pelo pesquisador fora da aplicação. O diagrama mostra responsabilidades lógicas, não uma infraestrutura distribuída.
