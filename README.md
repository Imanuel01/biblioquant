# BiblioQuant

Versão acadêmica: consulte `package.json` e a tag correspondente.

Aplicação web acadêmica para apoiar a construção de estratégias de busca e a análise bibliométrica quantitativa. O pesquisador mantém o controle das decisões; a ferramenta não consulta automaticamente as bases nem seleciona artigos por relevância.

## Fluxo de trabalho

1. **Projeto:** informe nome, pergunta e bases (Web of Science, Scopus, ScienceDirect e, opcionalmente, PubMed).
2. **Busca:** organize conceitos e termos em inglês; use sugestões opcionais de IA.
3. **Bases:** copie as consultas, execute-as nas plataformas externas, anote as contagens e exporte a matriz em Excel ou Word acadêmico.
4. **Importação:** importe os resultados em RIS (ou .nbib, no caso do PubMed); confira registros e duplicatas.
5. **Resultados:** examine indicadores descritivos e exporte os registros únicos em CSV.

## Instalação

Ambiente recomendado: Node.js 22 e npm. Na raiz do repositório:

```sh
npm ci
npm run dev
```

Abra http://localhost:3000. Para testar a importação, use `examples/exemplo.ris`.

### Autenticação e IA

Copie `.env.example` para `.env.local` e configure `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` para autenticação e projetos. Configure `SUPABASE_SECRET_KEY` e `OPENAI_API_KEY` exclusivamente no servidor para usar a IA e seu controle de cotas. Veja [Supabase](docs/SUPABASE.md) e [cotas](docs/AI-QUOTAS.md). `OPENAI_MODEL` e `OPENAI_BASE_URL` são opcionais. O modelo padrão configurado no código é `gpt-6-luna`; confirme que o modelo escolhido está disponível para sua conta. Sem chave, as etapas manuais continuam disponíveis. Nunca publique credenciais. Veja [integração de IA](docs/AI.md).

### Verificações

```sh
npm run lint
npm run test
npm run build
npm audit
npm audit --omit=dev
npm run start
```

O último comando serve o build de produção. O projeto utiliza Next.js, React, TypeScript, Zod, Vitest, write-excel-file e fflate.

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md)
- [Autenticação SSR](docs/AUTH-INFRASTRUCTURE.md)
- [Login e cadastro](docs/AUTH-PAGES.md)
- [Workspace](docs/PROJECT-WORKSPACE.md)
- [Persistência](docs/CLOUD-PERSISTENCE.md)
- [Supabase e migrações](docs/SUPABASE.md)
- [Cotas de IA](docs/AI-QUOTAS.md)
- [Exportação acadêmica](docs/ACADEMIC-EXPORT.md)
- [Gabarito RIS](docs/EXAMPLE-RIS.md)
- [Algoritmos bibliométricos](docs/BIBLIOMETRICS.md)
- [Integração com IA](docs/AI.md)
- [Modelo de dados](docs/DATA-MODEL.md)
- [Testes](docs/TESTING.md)
- [Publicação](docs/DEPLOYMENT.md)
- [Segurança](SECURITY.md)
- [Contribuição](CONTRIBUTING.md)
- [Histórico](CHANGELOG.md)
- [Validação acadêmica e release](docs/RELEASE-VALIDATION.md)

## Dados e limitações

Projetos são armazenados no Supabase, isolados por conta com RLS, e acessíveis após login em outros dispositivos. Rascunhos pendentes podem permanecer no sessionStorage; não há sincronização em tempo real. Registros RIS são processados no navegador; os metadados extraídos e nomes de arquivos são armazenados no banco, mas não os arquivos originais; a pergunta e os dados do conceito necessários à sugestão são enviados ao provedor de IA quando solicitados. Contagens das bases são inseridas manualmente. Resultados dependem dos filtros e da data de consulta escolhidos pelo pesquisador. A ferramenta não substitui avaliação metodológica ou acesso às bases.
