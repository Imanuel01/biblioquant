import { describe, expect, it } from "vitest";
import {
  MAX_COMBINATION_CONCEPTS,
  activeConcepts,
  blankProject,
  buildConceptSearch,
  combinationsTable,
  conceptCombinations,
  hitCountKey,
  matrixCombinations,
  dedupe,
  countBy,
  parseBibliographicFile,
  parseMedline,
  parseRis,
  recordsFromRis,
  toCsv,
  yearSeries,
  type BibliographicRecord,
  type Project,
} from "./bibliometrics";
import { combinationsWorkbook } from "./combinations-xlsx";

// Conta operadores booleanos fora de expressões entre aspas.
function countConnectors(query: string) {
  return (
    query.replace(/"[^"]*"/g, '""').match(/\b(AND|OR|NOT)\b/g) ?? []
  ).length;
}

const record = (overrides: Partial<BibliographicRecord>): BibliographicRecord => ({
  title: "Título",
  authors: [],
  year: "",
  journal: "",
  keywords: [],
  doi: "",
  ...overrides,
});

describe("buildConceptSearch", () => {
  const project: Project = {
    ...blankProject,
    concepts: [
      { id: "1", label: "IA", terms: "generative AI; LLM" },
      { id: "2", label: "Educação", terms: "higher education\nuniversity" },
    ],
  };

  it("une termos por OR, conceitos por AND e põe aspas em expressões", () => {
    expect(buildConceptSearch(activeConcepts(project), "scienceDirect").query).toBe(
      '("generative AI" OR LLM) AND ("higher education" OR university)',
    );
  });

  it("aplica o prefixo de campo de cada base", () => {
    expect(buildConceptSearch(activeConcepts(project), "wos").query).toMatch(/^TS=\(/);
    expect(buildConceptSearch(activeConcepts(project), "scopus").query).toMatch(/^TITLE-ABS-KEY\(/);
  });

  it("devolve vazio quando não há termos", () => {
    expect(buildConceptSearch(activeConcepts(blankProject), "wos").query).toBe("");
  });

});

describe("limite de conectores da ScienceDirect", () => {
  const concept = (id: string, terms: string[]) => ({ id, label: id, terms: terms.join("; ") });
  // A consulta real que a ScienceDirect recusou: 6 + 5 + 7 termos = 17 conectores.
  const failing: Project = {
    ...blankProject,
    concepts: [
      concept("ia", ["generative artificial intelligence", "generative AI", "GenAI", "large language models", "LLMs", "AI language models"]),
      concept("web", ["web based tool", "web application", "web platform", "online tool", "research support tool"]),
      concept("biblio", ["bibliometrics", "bibliometric analysis", "quantitative bibliometrics", "bibliometric indicators", "science mapping", "citation analysis", "publication metrics"]),
    ],
  };

  it("mantém a consulta dentro de 8 conectores e informa o que ficou de fora", () => {
    const { query, omitted, limit } = buildConceptSearch(activeConcepts(failing), "scienceDirect");
    expect(limit).toBe(8);
    expect(countConnectors(query)).toBeLessThanOrEqual(8);
    expect(countConnectors(query)).toBe(8);
    expect(omitted).toHaveLength(18 - 9);
    expect(omitted).toContain("publication metrics");
  });

  it("reparte o orçamento entre os conceitos e preserva a ordem dos termos", () => {
    const { query } = buildConceptSearch(activeConcepts(failing), "scienceDirect");
    expect(query).toBe(
      '("generative artificial intelligence" OR "generative AI" OR GenAI) AND ("web based tool" OR "web application" OR "web platform") AND (bibliometrics OR "bibliometric analysis" OR "quantitative bibliometrics")',
    );
  });

  it("não altera consultas que já cabem no limite nem as de outras bases", () => {
    const small: Project = { ...blankProject, concepts: [concept("a", ["x", "y"]), concept("b", ["z"])] };
    expect(buildConceptSearch(activeConcepts(small), "scienceDirect").omitted).toEqual([]);
    expect(buildConceptSearch(activeConcepts(small), "scienceDirect").query).toBe("(x OR y) AND (z)");
    expect(countConnectors(buildConceptSearch(activeConcepts(failing), "wos").query)).toBe(17);
    expect(buildConceptSearch(activeConcepts(failing), "scopus").query).toMatch(/publication metrics/);
  });

  it("não conta AND/OR dentro de frases entre aspas", () => {
    expect(countConnectors('("research and development" OR R) AND (x)')).toBe(2);
  });
});

describe("teste de combinações", () => {
  const project: Project = {
    ...blankProject,
    concepts: [
      { id: "a", label: "IA generativa", terms: "generative AI; LLM" },
      { id: "b", label: "Busca", terms: "search strategy" },
      { id: "c", label: "Estratégia", terms: "search string" },
      { id: "d", label: "Bibliometria", terms: "bibliometric analysis" },
    ],
  };

  it("lista cada conceito, depois pares e por último todos, com o número da etapa de busca", () => {
    expect(conceptCombinations(project).map((item) => item.code)).toEqual([
      "C1",
      "C2",
      "C3",
      "C4",
      "C1 + C2",
      "C1 + C3",
      "C1 + C4",
      "C2 + C3",
      "C2 + C4",
      "C3 + C4",
      "C1 + C2 + C3",
      "C1 + C2 + C4",
      "C1 + C3 + C4",
      "C2 + C3 + C4",
      "C1 + C2 + C3 + C4",
    ]);
  });

  it("a última combinação gera a mesma consulta final dos cartões", () => {
    const last = conceptCombinations(project).at(-1)!;
    expect(buildConceptSearch(last.concepts, "scopus").query).toBe(buildConceptSearch(activeConcepts(project), "scopus").query);
  });

  it("não gera combinações acima do limite de conceitos", () => {
    const many: Project = {
      ...blankProject,
      concepts: Array.from({ length: MAX_COMBINATION_CONCEPTS + 1 }, (_, index) => ({
        id: String(index),
        label: String(index),
        terms: `t${index}`,
      })),
    };
    expect(conceptCombinations(many)).toEqual([]);
    const [only] = matrixCombinations(many);
    expect(matrixCombinations(many)).toHaveLength(1);
    expect(buildConceptSearch(only.concepts, "wos").query).toBe(buildConceptSearch(activeConcepts(many), "wos").query);
  });

  const annotated = (): Project => {
    const query = buildConceptSearch([project.concepts[0]], "wos").query;
    return { ...project, hitCounts: { [hitCountKey("wos", query)]: 1234 } };
  };

  it("monta a tabela de exportação com resultados anotados e consultas por base", () => {
    const table = combinationsTable(annotated(), ["wos", "scopus"]);
    expect(table.sources).toEqual(["Web of Science", "Scopus"]);
    expect(table.rows).toHaveLength(15);
    expect(table.rows[0]).toEqual({
      code: "C1",
      names: "IA generativa",
      isFinal: false,
      counts: [1234, null],
      queries: ['TS=(("generative AI" OR LLM))', 'TITLE-ABS-KEY(("generative AI" OR LLM))'],
    });
    expect(table.rows.at(-1)?.isFinal).toBe(true);
  });

  it("gera a planilha com cabeçalho, números formatados e a consulta final destacada", () => {
    const [results, queries] = combinationsWorkbook(
      combinationsTable(annotated(), ["wos", "scopus"]),
      "Meu TCC",
      new Date(2026, 10, 8),
    );
    const subtitle = results.data[1][0] as { value: string };
    expect(subtitle.value).toBe("Projeto: Meu TCC · Exportado em 08/11/2026");

    const head = results.data[3].map((cell) => (cell as { value: string }).value);
    expect(head).toEqual(["Combinação", "Conceitos", "Web of Science", "Scopus"]);

    const [, , wos, scopus] = results.data[4] as { value: unknown; format?: string }[];
    expect(wos).toMatchObject({ value: 1234, type: Number, format: "#,##0" });
    expect(scopus.value).toBe("—");

    const final = results.data[18] as { value: string; bottomBorderStyle?: string }[];
    expect(final[0].value).toBe("C1 + C2 + C3 + C4 (final)");
    expect(final[0].bottomBorderStyle).toBe("thin");
    for (const row of results.data.slice(3, 19)) {
      for (const cell of row) {
        expect(cell).toMatchObject({ topBorderStyle: "thin", bottomBorderStyle: "thin", leftBorderStyle: "thin", rightBorderStyle: "thin" });
      }
    }

    // Uma linha por combinação e base, com a célula da combinação mesclada entre as bases.
    expect(queries.data).toHaveLength(4 + 15 * 2);
    expect(queries.data[4][0]).toMatchObject({ value: "C1", rowSpan: 2 });
    expect(queries.data[5][0]).toBeNull();
  });
});

describe("dedupe", () => {
  it("usa o DOI quando existe, ignorando maiúsculas", () => {
    const result = dedupe([
      record({ title: "A", doi: "10.1/ABC" }),
      record({ title: "A (outra grafia)", doi: "10.1/abc" }),
    ]);
    expect(result).toHaveLength(1);
  });

  it("sem DOI, compara título normalizado, ano e primeiro autor", () => {
    const result = dedupe([
      record({ title: "Modelos de Linguagem!", year: "2024", authors: ["Silva"] }),
      record({ title: "modelos de linguagem", year: "2024", authors: ["silva"] }),
      record({ title: "modelos de linguagem", year: "2025", authors: ["silva"] }),
    ]);
    expect(result).toHaveLength(2);
  });
});

describe("yearSeries", () => {
  it("ordena cronologicamente e preenche anos sem registros com zero", () => {
    const series = yearSeries([record({ year: "2025" }), record({ year: "2023" }), record({ year: "2023" })]);
    expect(series).toEqual([
      ["2023", 2],
      ["2024", 0],
      ["2025", 1],
    ]);
  });
});

describe("recordsFromRis", () => {
  it("lê o RIS da Web of Science, incluindo título quebrado em várias linhas", () => {
    const ris = [
      "\uFEFFTY  - JOUR",
      "AU  - Lima, Ana",
      "AU  - Costa, Bruno",
      "TI  - Generative AI for search strategies in",
      "   systematic reviews",
      "T2  - JOURNAL OF INFORMATION SCIENCE",
      "PY  - 2024",
      "KW  - large language models; search strategy",
      "DO  - 10.1177/ABC",
      "ER  -",
      "",
    ].join("\r\n");
    const [first] = recordsFromRis(ris, "savedrecs.ris");
    expect(first).toEqual({
      title: "Generative AI for search strategies in systematic reviews",
      authors: ["Lima, Ana", "Costa, Bruno"],
      year: "2024",
      journal: "JOURNAL OF INFORMATION SCIENCE",
      keywords: ["large language models", "search strategy"],
      doi: "10.1177/ABC",
    });
  });

  it("lê o RIS do Scopus, com uma palavra-chave por linha e DOI só no link", () => {
    const ris = [
      "TY  - JOUR",
      "AU  - Silva, C.",
      "T1  - Bibliometric analysis with LLMs",
      "PY  - 2023",
      "JO  - Scientometrics",
      "KW  - Bibliometrics",
      "KW  - ChatGPT",
      "UR  - https://doi.org/10.1007/xyz",
      "ER  - ",
      "",
      "TY  - JOUR",
      "AU  - Sem Título, D.",
      "PY  - 2022",
      "ER  - ",
    ].join("\n");
    const records = recordsFromRis(ris, "scopus.ris");
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      title: "Bibliometric analysis with LLMs",
      journal: "Scientometrics",
      keywords: ["Bibliometrics", "ChatGPT"],
      doi: "10.1007/xyz",
    });
  });

  it("lê o RIS da ScienceDirect, que traz a data completa e o DOI com prefixo", () => {
    const ris = [
      "TY  - JOUR",
      "T1  - Query formulation with generative models",
      "JO  - Information Processing & Management",
      "DA  - 2025/03/01/",
      "AU  - Souza, E.",
      "DO  - https://doi.org/10.1016/j.ipm.2025.1",
      "ER  - ",
    ].join("\n");
    const [first] = recordsFromRis(ris, "sciencedirect.ris");
    expect(first).toMatchObject({ year: "2025", doi: "10.1016/j.ipm.2025.1" });
  });

  it("falha com mensagem clara quando o arquivo não é RIS", () => {
    expect(() => recordsFromRis("Title,Authors\nA,B", "x.ris")).toThrow(/formato RIS/);
  });

  it("deduplica o mesmo artigo vindo de bases diferentes pelo DOI", () => {
    const wos = "TY  - JOUR\nTI  - A\nDO  - 10.1/X\nER  -\n";
    const scopus = "TY  - JOUR\nTI  - A (Scopus)\nUR  - https://doi.org/10.1/x\nER  - \n";
    const records = [...recordsFromRis(wos, "a.ris"), ...recordsFromRis(scopus, "b.ris")];
    expect(dedupe(records)).toHaveLength(1);
  });

  it("aceita quebras de linha só com CR, como no RIS exportado pela Web of Science", () => {
    // A Web of Science separa alguns campos com CR isolado (ex.: "WE  - ...\rAN  - ...").
    const wos = [
      "TY  - JOUR",
      "TI  - A",
      "DO  - 10.1/X",
      "WE  - Emerging Sources Citation Index (ESCI)\rAN  - WOS:000000000000001",
      "ER  -",
    ].join("\n");
    const scopus = "TY  - JOUR\nTI  - A\nDO  - 10.1/x\nER  -\n";
    const [first] = recordsFromRis(wos, "savedrecs.ris");
    expect(first.doi).toBe("10.1/X");
    expect(dedupe([first, ...recordsFromRis(scopus, "scopus.ris")])).toHaveLength(1);
  });
});

describe("toCsv", () => {
  it("protege células que o Excel interpretaria como fórmula", () => {
    const csv = toCsv([record({ title: "=HYPERLINK(1)" })]);
    expect(csv).toContain("\"'=HYPERLINK(1)\"");
  });
});

it("protege CSV contra fórmulas precedidas de espaços ou quebra de linha", () => {
  expect(toCsv([record({ title: "  =1+1" })])).toContain("\"'  =1+1\"");
  expect(toCsv([record({ title: "\n=1+1" })])).toContain("\"'\n=1+1\"");
});


describe("regressões acadêmicas da v1.3.0", () => {
  it("conta cada palavra-chave uma vez por publicação", () => {
    expect(countBy([record({ keywords: ["IA", " IA ", "", "IA"] }), record({ keywords: ["IA"] })], r => r.keywords)).toEqual([["IA", 2]]);
  });
  it("não duplica autor repetido no mesmo registro", () => {
    expect(countBy([record({ authors: ["Silva", "Silva"] })], r => r.authors)).toEqual([["Silva", 1]]);
  });
  it("ignora anos inválidos restaurados de dados antigos", () => {
    expect(yearSeries([record({year: "2024"}), record({year: "2024.5"}), record({year: "9999"})])).toEqual([["2024", 1]]);
  });
  it("informa quantos blocos RIS não tinham título", () => {
    const result = parseRis("TY  - JOUR\nTI  - Artigo\nER  -\nTY  - JOUR\nAU  - Silva\nER  -", "teste.ris");
    expect(result.records).toHaveLength(1);
    expect(result.skipped).toBe(1);
  });
  it("remove repetição exata de autores em tags alternativas", () => {
    expect(parseRis("TY  - JOUR\nTI  - A\nAU  - Silva\nA1  - Silva\nER  -", "a.ris").records[0].authors).toEqual(["Silva"]);
  });
  it("não gera grupos vazios em consultas", () => {
    expect(buildConceptSearch([{id:"1", label:"A", terms:"x"}, {id:"2", label:"B", terms:"; \n"}], "wos").query).toBe("TS=((x))");
  });
});

describe("PubMed", () => {
  const nbib = [
    "PMID- 39000001",
    "OWN - NLM",
    "TI  - Generative artificial intelligence for literature search strategies: a",
    "      scoping review.",
    "DP  - 2025 Mar",
    "LID - 10.1000/exemplo.2025.001 [doi]",
    "AB  - Resumo.",
    "FAU - Silva, Ana",
    "AU  - Silva A",
    "FAU - Souza, Bruno",
    "AU  - Souza B",
    "TA  - J Exemplo",
    "JT  - Journal of Exemplo",
    "OT  - bibliometrics",
    "OT  - large language models",
    "",
    "PMID- 39000002",
    "TI  - [Busca bibliográfica com IA].",
    "DP  - 2024",
    "AID - S0000-0000(24)00001-1 [pii]",
    "AID - 10.1000/EXEMPLO.2024.002 [doi]",
    "AU  - Lima C",
    "TA  - Rev Exemplo",
    "MH  - *Artificial Intelligence",
    "MH  - Bibliometrics/methods",
    "",
    "PMID- 39000003",
    "DP  - 2023",
    "AU  - Sem Titulo",
    "",
  ].join("\r\n");

  it("monta a consulta com [tiab] em cada termo", () => {
    const concepts = [
      { id: "1", label: "IA", terms: "generative AI; ChatGPT" },
      { id: "2", label: "Bibliometria", terms: "bibliometric" },
    ];
    expect(buildConceptSearch(concepts, "pubmed").query).toBe(
      '("generative AI"[tiab] OR ChatGPT[tiab]) AND (bibliometric[tiab])',
    );
  });

  it("lê o .nbib: título em várias linhas, DOI em LID ou AID, autores, ano, periódico e palavras-chave", () => {
    const { records, skipped } = parseMedline(nbib, "pubmed.nbib");
    expect(skipped).toBe(1);
    expect(records).toHaveLength(2);
    expect(records[0]).toEqual({
      title: "Generative artificial intelligence for literature search strategies: a scoping review.",
      authors: ["Silva A", "Souza B"],
      year: "2025",
      journal: "Journal of Exemplo",
      keywords: ["bibliometrics", "large language models"],
      doi: "10.1000/exemplo.2025.001",
    });
    expect(records[1].title).toBe("Busca bibliográfica com IA");
    expect(records[1].doi).toBe("10.1000/EXEMPLO.2024.002");
    expect(records[1].keywords).toEqual(["Artificial Intelligence", "Bibliometrics"]);
    expect(records[1].journal).toBe("Rev Exemplo");
  });

  it("escolhe o leitor pelo conteúdo e remove duplicata entre PubMed e RIS pelo DOI", () => {
    const fromNbib = parseBibliographicFile(nbib, "pubmed.txt").records;
    const fromRis = parseBibliographicFile(
      "TY  - JOUR\nTI  - Outro título\nDO  - 10.1000/exemplo.2025.001\nER  -",
      "scopus.ris",
    ).records;
    expect(dedupe([...fromRis, ...fromNbib])).toHaveLength(2);
  });

  it("recusa arquivo sem registros do PubMed", () => {
    expect(() => parseMedline("qualquer coisa", "x.nbib")).toThrow(/formato do PubMed/);
  });
});
