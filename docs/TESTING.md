# Testes e qualidade

Comandos: `npm run lint`, `npm run test`, `npm run build`, `npm audit`, `npm audit --omit=dev`.

## Referência histórica da v1.1.0

| Arquivo | Casos | Escopo |
|---|---:|---|
| bibliometrics.test.ts | 22 | Strings, limites, combinações, planilha, RIS, duplicatas, série anual e CSV |
| ai.test.ts | 8 | Validação e higienização |
| storage.test.ts | 10 | Restauração, legado, índices e dados inválidos |
| request-security.test.ts | 6 | Limites, origem e leitura de corpo |
| Total | 46 | Testes unitários |

O terminal da v1.0.8 registrou 43 testes aprovados, lint e build aprovados e zero vulnerabilidades reportadas pelo npm. Isso é uma observação daquela execução, não uma medição de cobertura percentual ou prova de segurança. O workflow CI configurado na v1.0.9 repete verificações sem chave real. Os três novos casos de restauração da v1.1.0 precisam ser executados para confirmar o total previsto. Não há suíte E2E automatizada no código-base.

## Regressão manual

- Criar projeto, editar conceitos, navegar e restaurar após recarregar.
- Em perfil de navegador descartável, simular dados inválidos; verificar que não são sobrescritos automaticamente e que cancelar o novo projeto mantém os dados.
- Executar sugestões com chave configurada e verificar mensagem sem chave.
- Conferir consultas para as três bases, omissões e contagens manuais.
- Abrir Excel e CSV exportados; verificar texto e números.
- Importar `examples/exemplo.ris`, arquivo inválido e entradas duplicadas.
- Verificar gráficos, responsividade, teclado e mensagens de erro.
- Conferir cabeçalhos e comportamento da API na hospedagem, sem gerar carga abusiva.

Registre versão, ambiente, data, entrada, resultado esperado, resultado observado e evidências. Testes unitários não substituem avaliação de usabilidade por participantes, nem comprovam a correção das contagens externas.

## Release 1.3.0

A v1.2.5 contém 104 casos previstos, dos quais 98 tiveram saída de terminal apresentada antes da adição do indicador. A revisão inclui seis regressões adicionais em bibliometria (110 previstos). Execute a suíte completa e registre o total real. Consulte [roteiro de validação](RELEASE-VALIDATION.md). Não existe suíte E2E automatizada nesta revisão.
