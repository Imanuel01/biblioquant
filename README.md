# BiblioQuant

Aplicação web que guia a construção de estratégias de busca e a análise bibliométrica quantitativa
(Next.js + TypeScript). As etapas são: projeto, estratégia de busca, pesquisa nas bases, importação dos
resultados e análise.

## Como rodar

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # testes unitários (Vitest)
npm run lint
npm run build
```

## Configuração da IA (OpenAI)

O assistente sugere conceitos e termos de busca a partir da pergunta de pesquisa. A chamada é feita
apenas no servidor (`src/app/api/suggest/route.ts`); a chave nunca vai para o navegador.

1. Copie `.env.example` para `.env.local`.
2. Preencha `OPENAI_API_KEY`. Opcionalmente defina `OPENAI_MODEL` (padrão: `gpt-6-luna`).
3. Reinicie o `npm run dev` se ele já estiver rodando.

Sem a chave, o recurso exibe uma mensagem clara e o restante do site funciona normalmente.

### Como a IA é usada

- A IA **apenas sugere** conceitos e termos. Nada entra no projeto sem o clique do pesquisador, e tudo
  continua editável.
- A sintaxe de cada base (`TS=`, `TITLE-ABS-KEY`, aspas, `AND`/`OR`) é montada por regras do sistema
  (`createSearch` em `src/lib/bibliometrics.ts`), não pelo modelo.
- As respostas usam saída estruturada (JSON Schema) e são validadas e higienizadas
  (`src/lib/ai.ts`): aspas, parênteses, curingas, etiquetas de campo e operadores soltos são removidos.
- Enviamos ao provedor apenas a pergunta de pesquisa (e, nas sugestões de termos, o nome e os termos do
  conceito). Os registros importados nunca saem do navegador. As requisições usam `store: false`.
- Cada uso é registrado no projeto (data, modelo, versão do prompt, entrada e resumo) e aparece na etapa
  de resultados, para documentar o processo no trabalho. A versão do prompt é `PROMPT_VERSION` em
  `src/lib/ai.ts`; altere-a sempre que mudar as instruções em `src/lib/openai.server.ts`.
- Há um limitador simples em memória (20 requisições por 10 minutos por IP). Para produção com várias
  instâncias, use um armazenamento compartilhado.

## Estrutura

- `src/app/page.tsx`: fluxo guiado.
- `src/lib/bibliometrics.ts`: leitura de arquivos RIS, deduplicação, consultas e indicadores.
- `src/lib/ai.ts`, `src/lib/openai.server.ts`: validação, prompts e chamada ao provedor.
- `src/components/`: ícones, ilustrações e componentes do assistente de IA.

Os dados do projeto ficam salvos apenas no navegador (`localStorage`).
