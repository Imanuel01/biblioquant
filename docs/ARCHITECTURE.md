# Arquitetura

O BiblioQuant é uma aplicação Next.js (App Router) com interface React e TypeScript. O processamento bibliométrico e o estado ativo do projeto ficam no navegador, com persistência no Supabase; a chamada à IA é intermediada pela rota de servidor `/api/suggest`.

```mermaid
flowchart TD
    U[Pesquisador] --> P[page.tsx]
    P --> C[Componentes das cinco etapas]
    P --> H[Hooks React]
    H --> B[Núcleo bibliométrico]
    H --> W[ProjectWorkspace]
    W --> S[CloudProjects]
    S --> L[(Supabase PostgreSQL / RLS)]
    W --> D[sessionStorage: rascunho]
    C --> A[ai-client.ts]
    A --> R[POST /api/suggest]
    R --> V[Autenticação e validação]
    V --> Q[Reserva de cota no Supabase]
    C --> M[AiUsageMeter]
    M --> R2[GET /api/ai/usage]
    R2 --> L
    Q --> O[openai.server.ts]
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
| `src/components/ProjectWorkspace.tsx` | Biblioteca autenticada, autosave e recuperação |
| `src/lib/cloud-projects.ts` | Repositório Supabase e controle de revisões |
| `src/lib/ai-quota.server.ts` | Reserva de cota no servidor |
| `src/hooks/useBibliometricResults.ts` | Indicadores derivados dos registros deduplicados |
| `src/lib/bibliometrics/` | Tipos, constantes, busca, combinações, RIS, deduplicação, indicadores e CSV |
| `src/lib/bibliometrics.ts` | Fachada de exportação para compatibilidade dos imports |
| `src/lib/combinations-xlsx.ts` | Geração do Excel no navegador |
| `src/lib/combinations-docx.ts` | Geração de tabela Word editável no navegador |
| `src/components/AiUsageMeter.tsx`, `src/app/api/ai/usage/route.ts` | Indicador autenticado de consumo |
| `src/lib/storage.ts` | Serialização, validação e migração |
| `src/lib/wizard.ts` | Definição das etapas |
| `src/lib/ai.ts` | Contratos Zod e higienização das sugestões |
| `src/lib/request-security.ts` | Limitação de requisições, origem e leitura do corpo |
| `src/styles/` | 16 módulos CSS importados por `globals.css` |

## Decisões e limites

Há autenticação Supabase e armazenamento remoto por conta. Não há integração automatizada com as bases científicas. O estado React é centralizado pelos hooks, não por uma biblioteca externa. O núcleo científico não depende da interface. As buscas são executadas manualmente pelo pesquisador fora da aplicação. O diagrama mostra responsabilidades lógicas, não uma infraestrutura distribuída.
