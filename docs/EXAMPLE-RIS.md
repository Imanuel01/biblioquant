# Gabarito de validação: examples/exemplo.ris

Valores esperados calculados a partir do conteúdo do arquivo de exemplo e do critério de deduplicação do sistema; não são resultados de uma execução no navegador.

| Métrica | Esperado após uma importação |
|---|---:|
| Registros aceitos | 10 |
| Registros descartados sem título | 0 |
| Ocorrências duplicadas | 1 |
| Registros únicos | 9 |
| Autores distintos | 9 |
| Periódicos distintos | 6 |
| Anos distintos | 7 |

O primeiro e o último registro têm o DOI `10.1000/example.1`; mantém-se a primeira ocorrência. Ao importar o arquivo novamente no mesmo projeto, espera-se 20 registros, 9 únicos e 11 duplicatas, se a segunda importação for aceita.

## Distribuição anual

| Ano | Publicações |
|---|---:|
| 2020 | 1 |
| 2021 | 1 |
| 2022 | 1 |
| 2023 | 2 |
| 2024 | 2 |
| 2025 | 1 |
| 2026 | 1 |

Autores: Lima, Ana e Costa, Bruno (3 cada); Silva, Carla (2); Almeida, Fernanda; Martins, Igor; Nunes, Helena; Pereira, Diego; Rocha, Gabriel; Souza, Eduardo (1 cada). Periódicos: Journal of Information Science, Scientometrics e Journal of Informetrics (2 cada); Information Processing & Management, Systematic Reviews e JAMIA Open (1 cada).

Palavras-chave: bibliometrics (4); generative AI e search strategy (3 cada); bibliometric analysis, boolean query e large language model (2 cada); keywords, literature review, query formulation, search string e systematic review (1 cada). A interface exibe os rankings limitados; use o CSV para conferir todos os valores. Os valores são frequências por publicação, não citações.

Registre capturas, arquivo exportado e divergências conforme [RELEASE-VALIDATION.md](RELEASE-VALIDATION.md). O exemplo é sintético e não representa um levantamento científico real.
