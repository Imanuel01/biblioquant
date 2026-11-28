# BiblioQuant

Versão do pacote: **1.1.0** (consolidação acadêmica).

Aplicação web acadêmica para apoiar a construção de estratégias de busca e a análise bibliométrica quantitativa. O pesquisador mantém o controle das decisões; a ferramenta não consulta automaticamente as bases nem seleciona artigos por relevância.

## Fluxo de trabalho

1. **Projeto:** informe nome, pergunta e bases (Web of Science, Scopus e ScienceDirect).
2. **Busca:** organize conceitos e termos em inglês; use sugestões opcionais de IA.
3. **Bases:** copie as consultas, execute-as nas plataformas externas, anote as contagens e exporte a matriz em Excel.
4. **Importação:** importe os resultados em RIS; confira registros e duplicatas.
5. **Resultados:** examine indicadores descritivos e exporte os registros únicos em CSV.

## Instalação

Ambiente recomendado: Node.js 22 e npm. Na raiz do repositório:

```sh
npm ci
npm run dev
```

Abra http://localhost:3000. Para testar a importação, use `examples/exemplo.ris`.

### IA opcional

Copie `.env.example` para `.env.local` e configure `OPENAI_API_KEY` no servidor. `OPENAI_MODEL` e `OPENAI_BASE_URL` são opcionais. O modelo padrão configurado no código é `gpt-6-luna`; confirme que o modelo escolhido está disponível para sua conta. Sem chave, as etapas manuais continuam disponíveis. Nunca publique credenciais. Veja [integração de IA](docs/AI.md).

### Verificações

```sh
npm run lint
npm run test
npm run build
npm audit
npm audit --omit=dev
npm run start
```

O último comando serve o build de produção. O projeto utiliza Next.js, React, TypeScript, Zod, Vitest e write-excel-file.

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md)
- [Algoritmos bibliométricos](docs/BIBLIOMETRICS.md)
- [Integração com IA](docs/AI.md)
- [Modelo de dados](docs/DATA-MODEL.md)
- [Testes](docs/TESTING.md)
- [Publicação](docs/DEPLOYMENT.md)
- [Segurança](SECURITY.md)
- [Contribuição](CONTRIBUTING.md)
- [Histórico](CHANGELOG.md)

## Dados e limitações

O projeto é armazenado no localStorage do navegador, sem sincronização entre dispositivos. Registros RIS são processados localmente; a pergunta e os dados do conceito necessários à sugestão são enviados ao provedor de IA quando solicitados. Contagens das bases são inseridas manualmente. Resultados dependem dos filtros e da data de consulta escolhidos pelo pesquisador. A ferramenta não substitui avaliação metodológica ou acesso às bases.
