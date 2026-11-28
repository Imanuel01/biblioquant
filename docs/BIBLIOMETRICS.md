# Processamento bibliométrico

## Estratégia de busca

`search.ts` separa termos por ponto e vírgula ou quebra de linha, remove espaços nas extremidades e descarta termos vazios. Conceitos ativos são aqueles com pelo menos um termo (o campo opcional `included` não é consultado pelo algoritmo atual). Expressões com espaços recebem aspas. Termos do mesmo conceito são ligados por OR; conceitos por AND. Exemplo ilustrativo:

```text
("generative AI" OR LLM) AND (bibliometrics OR "citation analysis")
```

Web of Science recebe `TS=(...)`; Scopus recebe `TITLE-ABS-KEY(...)`; ScienceDirect recebe a expressão sem prefixo. Para ScienceDirect o sistema aplica um limite configurado de oito conectores: distribui até nove termos entre os grupos, priorizando um termo por grupo e depois distribuindo o restante em rodadas na ordem original. Se houver mais de nove grupos, os excedentes são omitidos. A lista de termos omitidos é retornada. O limite é uma regra implementada, não garantia de aceitação de toda consulta manual pelas plataformas.

## Combinações

`combinations.ts` enumera subconjuntos não vazios por máscaras de bits e ordena por cardinalidade e posição original. Para n conceitos ativos, há 2^n - 1 combinações; até cinco conceitos são enumerados (31 combinações para cinco). Acima disso, a matriz usa apenas a combinação final. As contagens são informadas pelo pesquisador e vinculadas à base e ao texto exato da consulta. Alterar a consulta impede a reutilização automática da contagem anterior.

## RIS

`ris.ts` interpreta blocos TY/ER, aceita continuação de linhas e descarta registros sem título, informando o total ignorado na importação. Campos: TI/T1 (título), AU/A1 (autores), PY/Y1/DA (ano), T2/JF/JO/JA (periódico), KW (palavras-chave), DO ou URL de DOI em UR. Anos reconhecidos pelo parser pertencem a 1900–2099. Remove prefixos de DOI. A importação aceita até 20 arquivos e 10 MiB por operação, não por projeto.

## Deduplicação

`recordKey` prioriza DOI em minúsculas; sem DOI, usa título normalizado (acentos, pontuação, caixa e espaços), ano e primeiro autor em minúsculas. `dedupe` mantém a primeira ocorrência de cada chave. Registros com DOI e sem DOI não são automaticamente reconciliados entre si; variações de metadados podem escapar à identificação. Não há deduplicação aproximada nem fusão de metadados.

## Indicadores e exportações

A partir dos registros únicos: quantidade de registros e duplicatas, autores distintos, anos com registros e frequência de autores, periódicos e palavras-chave. `countBy` conta cada valor textual não vazio uma vez por publicação (após remover espaços nas extremidades), ordena por frequência decrescente (desempate alfabético) e retorna seis itens por padrão. `yearSeries` preenche lacunas com zero, exceto quando a amplitude excede 40 anos. Variações de caixa, grafia, abreviações e homônimos não são reconciliados; não equivale a desambiguação de autores. Anos fora de 1900–2099 são ignorados na série. Não há cálculo de índice h, redes de coautoria ou análise de citações.

Excel: planilhas Resultados e Consultas com contagens anotadas e strings; Word: tabela acadêmica editável de contagens por combinação e base. Consulte [exportação acadêmica](ACADEMIC-EXPORT.md). CSV: título, autores, ano, periódico, palavras-chave e DOI dos registros únicos. A exportação não é um backup integral do projeto.

## Reprodutibilidade acadêmica

Registre base, data de consulta, período, filtros, tipos documentais, strings efetivamente executadas e números reais. Esses metadados metodológicos devem ser documentados pelo pesquisador; não são todos campos estruturados no sistema. Não confunda número de resultados de uma consulta com número de registros exportados ou únicos.
