# Integração com inteligência artificial

A IA é opcional e sugere conceitos e termos; o pesquisador escolhe o que incorporar. As consultas booleanas são construídas deterministicamente por `buildConceptSearch`, não pelo modelo.

## Contrato

`POST /api/suggest`, Content-Type `application/json`:

```json
{"mode":"concepts","question":"Como a IA generativa apoia pesquisas científicas?"}
```

```json
{"mode":"terms","question":"Como a IA generativa apoia pesquisas científicas?","label":"IA generativa","terms":["generative AI"]}
```

Zod valida modo, pergunta (10–1000 caracteres após trim), nome do conceito (2–120) e até 40 termos com até 120 caracteres cada. Sucesso: `ok: true`, `mode`, `meta` (model, at, promptVersion) e `concepts` ou `terms`. Falha: `ok: false`, `code`, `message`, com status HTTP correspondente. Consulte `src/lib/ai.ts` e `openai.server.ts` para os contratos completos.

A rota valida origem e Content-Type, exige sessão válida e aplica cotas persistentes no Supabase e lê até 32.000 bytes/8.000 unidades de string JS. O servidor chama `/responses` no endpoint configurado, usando JSON Schema, `store: false`, limite de 4.000 tokens de saída, timeout de 30 segundos e bloqueio de redirecionamentos. A resposta é validada e termos são higienizados e deduplicados. Isso reduz problemas de sintaxe, mas não garante pertinência científica.

## Configuração e privacidade

`OPENAI_API_KEY` somente no servidor; `OPENAI_MODEL` (padrão no código: `gpt-6-luna`); `OPENAI_BASE_URL` (padrão: `https://api.openai.com/v1`). Configure apenas endpoints confiáveis. O modelo deve ser acessível pela conta utilizada. O código solicita `store: false`, o que não constitui garantia de ausência de retenção pelo provedor. Pergunta, nome e termos do conceito são enviados quando necessários; registros RIS não são enviados nesse fluxo. Não insira dados pessoais ou sigilosos na pergunta.

O histórico `aiLog` do projeto, persistido com seus demais dados, registra ID, data, modelo, versão do prompt, tipo, entrada e resumo. A versão atual do prompt é `2026-11-08.3`. Atualize `PROMPT_VERSION` quando alterar as instruções. A rota exige autenticação e reserva uma tentativa antes de chamar o provedor. Consulte AI-QUOTAS.md para configuração e limites.
