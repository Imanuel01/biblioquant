# Testes e qualidade

Comandos: `npm run lint`, `npm run test`, `npm run build`, `npm audit`, `npm audit --omit=dev`.

## Suíte da v1.0.8

| Arquivo | Casos | Escopo |
|---|---:|---|
| bibliometrics.test.ts | 22 | Strings, limites, combinações, planilha, RIS, duplicatas, série anual e CSV |
| ai.test.ts | 8 | Validação e higienização |
| storage.test.ts | 7 | Restauração, legado, índices e dados inválidos |
| request-security.test.ts | 6 | Limites, origem e leitura de corpo |
| Total | 43 | Testes unitários |

O terminal da v1.0.8 registrou 43 testes aprovados, lint e build aprovados e zero vulnerabilidades reportadas pelo npm. Isso é uma observação daquela execução, não uma medição de cobertura percentual ou prova de segurança. O workflow CI proposto repete verificações sem chave real. Não há suíte E2E automatizada no código-base.

## Regressão manual

- Criar projeto, editar conceitos, navegar e restaurar após recarregar.
- Executar sugestões com chave configurada e verificar mensagem sem chave.
- Conferir consultas para as três bases, omissões e contagens manuais.
- Abrir Excel e CSV exportados; verificar texto e números.
- Importar `examples/exemplo.ris`, arquivo inválido e entradas duplicadas.
- Verificar gráficos, responsividade, teclado e mensagens de erro.
- Conferir cabeçalhos e comportamento da API na hospedagem, sem gerar carga abusiva.

Registre versão, ambiente, data, entrada, resultado esperado, resultado observado e evidências. Testes unitários não substituem avaliação de usabilidade por participantes, nem comprovam a correção das contagens externas.
