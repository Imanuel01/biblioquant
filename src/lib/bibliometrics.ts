import type { AiRun } from "./ai";

export type SourceId = "wos" | "scopus" | "scienceDirect";
export type Concept = { id: string; label: string; terms: string; included?: boolean };
export type BibliographicRecord = {
  title: string;
  authors: string[];
  year: string;
  journal: string;
  keywords: string[];
  doi: string;
};
export type Project = {
  title: string;
  question: string;
  sources: SourceId[];
  concepts: Concept[];
  searchesConfirmed: boolean;
  records: BibliographicRecord[];
  importedFiles: string[];
  aiLog: AiRun[];
  // Resultados anotados no teste de combinações, por base e texto exato da consulta. Se os termos
  // mudam, a consulta muda e a anotação antiga deixa de aparecer.
  hitCounts: Record<string, number>;
};

export const STORAGE_KEY = "biblioquant-guided-project-v1";

export const sources: {
  id: SourceId;
  label: string;
  description: string;
  // Passo a passo mostrado ao lado de cada consulta, com os nomes dos botões como aparecem no site.
  pasteSteps: string[];
  exportHint: string;
}[] = [
  {
    id: "wos",
    label: "Web of Science",
    description: "Coleção Principal (Core Collection)",
    pasteSteps: [
      "Na Web of Science, confira se a coleção selecionada é a Web of Science Core Collection.",
      "Clique em “Advanced Search” (Pesquisa avançada). A busca básica não entende o código TS=.",
      "Apague o que houver na caixa “Query Preview” e cole a consulta inteira, incluindo TS=( ... ).",
      "Clique em “Search” e anote ao lado o número de resultados.",
    ],
    exportHint:
      "Clique em “Export” e escolha “RIS (other reference software)”, com “Full Record”. A base exporta até 1.000 registros por vez: se houver mais, exporte em lotes (1–1000, 1001–2000…) e importe todos os arquivos.",
  },
  {
    id: "scopus",
    label: "Scopus",
    description: "Busca avançada de documentos",
    pasteSteps: [
      "No Scopus, na tela de busca de documentos, clique em “Advanced document search” (Busca avançada).",
      "Apague o que houver na caixa de consulta e cole a consulta inteira, incluindo TITLE-ABS-KEY( ... ).",
      "Clique em “Search” e anote ao lado o número de documentos encontrados.",
    ],
    exportHint:
      "Selecione todos os resultados, clique em “Export” e escolha “RIS”. Marque “Citation information” e “Abstract & keywords”, que é onde ficam as palavras-chave.",
  },
  {
    id: "scienceDirect",
    label: "ScienceDirect",
    description: "Busca avançada por conteúdo",
    pasteSteps: [
      "Na ScienceDirect, clique em “Advanced search” (Busca avançada), ao lado da caixa de busca.",
      "Cole a consulta no campo “Title, abstract or author-specified keywords”. Ela não leva código de campo: o próprio campo já limita a título, resumo e palavras-chave.",
      "Deixe os outros campos vazios e clique em “Search”.",
      "Anote ao lado o número de resultados. Se a base recusar a consulta, ela passou do limite de 8 conectores.",
    ],
    exportHint:
      "Selecione os artigos da página, clique em “Export” e escolha “Export citation to RIS”. A base exporta poucos registros por vez: mostre 100 por página, exporte página a página e importe todos os arquivos.",
  },
];

export const blankProject: Project = {
  title: "",
  question: "",
  sources: ["wos", "scopus", "scienceDirect"],
  concepts: [
    { id: "concept-1", label: "", terms: "" },
    { id: "concept-2", label: "", terms: "" },
  ],
  searchesConfirmed: false,
  records: [],
  importedFiles: [],
  aiLog: [],
  hitCounts: {},
};

// Linha de campo RIS: duas letras (ou letra e dígito), espaços, hífen e o valor ("TI  - Título").
// As bases variam no número de espaços, e algumas omitem o espaço depois do hífen em "ER  -".
const RIS_LINE = /^([A-Z][A-Z0-9])\s{1,2}-(?:\s(.*))?$/;

// Cada base usa códigos diferentes para o mesmo dado; vale o primeiro que vier preenchido.
const RIS_FIELDS = {
  title: ["TI", "T1"],
  authors: ["AU", "A1"],
  year: ["PY", "Y1", "DA"],
  journal: ["T2", "JF", "JO", "JA"],
  keywords: ["KW"],
  doi: ["DO"],
} as const;

function parseRisBlocks(text: string): Map<string, string[]>[] {
  const records: Map<string, string[]>[] = [];
  let current: Map<string, string[]> | null = null;
  let lastTag = "";

  for (const rawLine of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, "");
    const match = RIS_LINE.exec(line);
    if (!match) {
      // Linha sem código continua o valor anterior (a Web of Science quebra títulos longos).
      const values = current?.get(lastTag);
      if (values && line.trim()) values[values.length - 1] += ` ${line.trim()}`;
      continue;
    }
    const [, tag, value = ""] = match;
    if (tag === "TY") {
      current = new Map();
      lastTag = "";
      continue;
    }
    if (!current) continue;
    if (tag === "ER") {
      records.push(current);
      current = null;
      continue;
    }
    const values = current.get(tag) ?? [];
    values.push(value.trim());
    current.set(tag, values);
    lastTag = tag;
  }
  if (current && current.size > 0) records.push(current);
  return records;
}

function doiFrom(block: Map<string, string[]>) {
  const direct = block.get("DO")?.find(Boolean);
  const fromLink = (block.get("UR") ?? []).find((url) => /doi\.org\//i.test(url));
  return (direct ?? fromLink ?? "")
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "")
    .trim();
}

export function recordsFromRis(text: string, fileName: string): BibliographicRecord[] {
  const blocks = parseRisBlocks(text);
  if (blocks.length === 0) {
    throw new Error(
      `${fileName}: não encontrei registros no formato RIS. Exporte da base escolhendo a opção “RIS”.`,
    );
  }

  const first = (block: Map<string, string[]>, tags: readonly string[]) => {
    for (const tag of tags) {
      const value = block.get(tag)?.find(Boolean);
      if (value) return value;
    }
    return "";
  };
  const all = (block: Map<string, string[]>, tags: readonly string[]) =>
    tags.flatMap((tag) => block.get(tag) ?? []);

  return blocks.flatMap((block) => {
    const title = first(block, RIS_FIELDS.title);
    if (!title) return [];
    return [
      {
        title,
        authors: all(block, RIS_FIELDS.authors).filter(Boolean),
        year: first(block, RIS_FIELDS.year).match(/\b(?:19|20)\d{2}\b/)?.[0] ?? "",
        journal: first(block, RIS_FIELDS.journal),
        keywords: all(block, RIS_FIELDS.keywords)
          .flatMap((value) => value.split(/\s*;\s*/))
          .filter(Boolean),
        doi: doiFrom(block),
      },
    ];
  });
}

export function recordKey(record: BibliographicRecord) {
  if (record.doi) return `doi:${record.doi.toLowerCase().replace(/^doi:\s*/, "")}`;
  const title = record.title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  return `title:${title}|year:${record.year}|author:${(record.authors[0] ?? "").toLowerCase()}`;
}

export function dedupe(records: BibliographicRecord[]) {
  const seen = new Set<string>();
  return records.filter((record) => {
    const key = recordKey(record);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function conceptTerms(concept: Concept): string[] {
  return concept.terms
    .split(/[;\n]/)
    .map((term) => term.trim())
    .filter(Boolean);
}

// Conceitos desmarcados (included === false) ficam no projeto, mas fora da consulta.
export function activeConcepts(project: Project) {
  return project.concepts.filter(
    (concept) => concept.included !== false && conceptTerms(concept).length > 0,
  );
}

// Limite de conectores booleanos (AND/OR/NOT) por campo, informado pela própria base. Na
// ScienceDirect a busca avançada recusa consultas com mais de 8 ("max 8 per field").
export const CONNECTOR_LIMITS: Partial<Record<SourceId, number>> = { scienceDirect: 8 };

// Uma consulta com N termos no total tem N - 1 conectores: cada conceito soma (n - 1) OR e os
// conceitos se ligam por (k - 1) AND. Logo, o limite L comporta L + 1 termos. Mantém ao menos um
// termo por conceito e reparte o restante em rodadas, preservando a ordem em que o pesquisador
// listou os termos (os primeiros são tratados como os mais importantes).
function fitToConnectorLimit(groups: string[][], limit: number) {
  const maxTerms = limit + 1;
  const total = groups.reduce((sum, group) => sum + group.length, 0);
  if (total <= maxTerms) return { kept: groups, omitted: [] as string[] };

  const droppedGroups = groups.slice(maxTerms);
  const active = groups.slice(0, maxTerms);
  const keep = active.map(() => 1);
  let budget = maxTerms - active.length;
  while (budget > 0) {
    let progressed = false;
    for (let index = 0; index < active.length && budget > 0; index += 1) {
      if (keep[index] < active[index].length) {
        keep[index] += 1;
        budget -= 1;
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  return {
    kept: active.map((group, index) => group.slice(0, keep[index])),
    omitted: [
      ...active.flatMap((group, index) => group.slice(keep[index])),
      ...droppedGroups.flat(),
    ],
  };
}

export function buildSearch(project: Project, source: SourceId) {
  return buildConceptSearch(activeConcepts(project), source);
}

export function buildConceptSearch(concepts: Concept[], source: SourceId) {
  let groups = concepts.map(conceptTerms);
  let omitted: string[] = [];
  const limit = CONNECTOR_LIMITS[source];
  if (limit !== undefined) {
    const fitted = fitToConnectorLimit(groups, limit);
    groups = fitted.kept;
    omitted = fitted.omitted;
  }
  const blocks = groups.map(
    (terms) =>
      `(${terms.map((term) => (term.includes(" ") ? `"${term.replaceAll('"', "")}"` : term)).join(" OR ")})`,
  );
  const expression = blocks.join(" AND ");
  let query = expression;
  if (expression) {
    if (source === "wos") query = `TS=(${expression})`;
    else if (source === "scopus") query = `TITLE-ABS-KEY(${expression})`;
  }
  return { query, omitted, limit };
}

export function createSearch(project: Project, source: SourceId) {
  return buildSearch(project, source).query;
}

// Conta AND/OR/NOT fora de frases entre aspas.
export function countConnectors(query: string) {
  return (query.replace(/"[^"]*"/g, '""').match(/\b(AND|OR|NOT)\b/g) ?? []).length;
}

// Com n conceitos há 2^n - 1 combinações; acima de 5 (31 linhas por base) o teste fica impraticável.
export const MAX_COMBINATION_CONCEPTS = 5;

export type Combination = {
  key: string;
  // Rótulo curto como "C1 + C3", com o número que o conceito tem na etapa de busca.
  code: string;
  concepts: Concept[];
};

// Todas as combinações dos conceitos marcados: primeiro cada um sozinho, depois os pares e assim
// por diante, até a consulta final com todos.
export function conceptCombinations(project: Project): Combination[] {
  const active = activeConcepts(project);
  if (active.length === 0 || active.length > MAX_COMBINATION_CONCEPTS) return [];
  const number = conceptNumber(project);
  const subsets: Concept[][] = [];
  for (let mask = 1; mask < 1 << active.length; mask += 1) {
    subsets.push(active.filter((_, index) => mask & (1 << index)));
  }
  subsets.sort((a, b) => {
    if (a.length !== b.length) return a.length - b.length;
    for (let index = 0; index < a.length; index += 1) {
      const diff = number(a[index]) - number(b[index]);
      if (diff !== 0) return diff;
    }
    return 0;
  });
  return subsets.map((concepts) => combinationOf(project, concepts));
}

// A combinação com todos os conceitos marcados: é a consulta final que vai para cada base.
export function finalCombination(project: Project): Combination | null {
  const active = activeConcepts(project);
  return active.length === 0 ? null : combinationOf(project, active);
}

// Linhas da tabela da etapa de bases. Acima do limite de conceitos, só a consulta final.
export function matrixCombinations(project: Project): Combination[] {
  const all = conceptCombinations(project);
  if (all.length > 0) return all;
  const final = finalCombination(project);
  return final ? [final] : [];
}

function conceptNumber(project: Project) {
  return (concept: Concept) => project.concepts.indexOf(concept) + 1;
}

function combinationOf(project: Project, concepts: Concept[]): Combination {
  const number = conceptNumber(project);
  return {
    key: concepts.map((concept) => concept.id).join("+"),
    code: concepts.map((concept) => `C${number(concept)}`).join(" + "),
    concepts,
  };
}

export function hitCountKey(source: SourceId, query: string) {
  return `${source}|${query}`;
}

export type CombinationTableRow = {
  code: string;
  names: string;
  isFinal: boolean;
  // Na mesma ordem de `sources` da tabela; null quando o número não foi anotado.
  counts: (number | null)[];
  queries: string[];
};

export type CombinationTable = {
  sources: string[];
  rows: CombinationTableRow[];
};

export function combinationsTable(project: Project, sourceIds: SourceId[]): CombinationTable {
  const selected = sources.filter((source) => sourceIds.includes(source.id));
  const combinations = matrixCombinations(project);
  return {
    sources: selected.map((source) => source.label),
    rows: combinations.map((combination, index) => {
      const queries = selected.map(
        (source) => [source.id, buildConceptSearch(combination.concepts, source.id).query] as const,
      );
      return {
        code: combination.code,
        names: combination.concepts.map((concept) => concept.label.trim() || "Sem nome").join(" AND "),
        isFinal: index === combinations.length - 1,
        counts: queries.map(([id, query]) => project.hitCounts[hitCountKey(id, query)] ?? null),
        queries: queries.map(([, query]) => query),
      };
    }),
  };
}

export function countBy(
  records: BibliographicRecord[],
  getValues: (record: BibliographicRecord) => string[],
  limit = 6,
) {
  const counts = new Map<string, number>();
  records.forEach((record) =>
    getValues(record)
      .map((value) => value.trim())
      .filter(Boolean)
      .forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1)),
  );
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit);
}

// Ordem cronológica; anos sem registros aparecem com zero para não distorcer a linha do tempo.
export function yearSeries(records: BibliographicRecord[]): [string, number][] {
  const counts = new Map<number, number>();
  records.forEach((record) => {
    const year = Number(record.year);
    if (year) counts.set(year, (counts.get(year) ?? 0) + 1);
  });
  if (counts.size === 0) return [];
  const years = [...counts.keys()];
  const first = Math.min(...years);
  const last = Math.max(...years);
  if (last - first > 40) {
    return years.sort((a, b) => a - b).map((year) => [String(year), counts.get(year) ?? 0]);
  }
  return Array.from({ length: last - first + 1 }, (_, index) => {
    const year = first + index;
    return [String(year), counts.get(year) ?? 0] as [string, number];
  });
}

// Evita que o Excel interprete células iniciadas por =, +, - ou @ como fórmulas.
function safeCell(value: string) {
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${text.replaceAll('"', '""')}"`;
}

export function toCsv(records: BibliographicRecord[]) {
  const header = ["Título", "Autores", "Ano", "Periódico", "Palavras-chave", "DOI"];
  const rows = records.map((record) => [
    record.title,
    record.authors.join("; "),
    record.year,
    record.journal,
    record.keywords.join("; "),
    record.doi,
  ]);
  return [header, ...rows].map((row) => row.map(safeCell).join(",")).join("\r\n");
}
