import type { Project, SourceId } from "./types";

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
  {
    id: "pubmed",
    label: "PubMed",
    description: "Busca avançada (título e resumo)",
    pasteSteps: [
      "No PubMed, clique em “Advanced” (Busca avançada), abaixo da caixa de busca.",
      "Cole a consulta inteira na caixa “Query box”. Cada termo já vem com [tiab], que limita a busca a título e resumo.",
      "Clique em “Search” e anote ao lado o número de resultados.",
    ],
    exportHint:
      "O PubMed não exporta em RIS. Clique em “Send to” → “Citation manager”, escolha “All results” e clique em “Create file”: o arquivo .nbib baixado é aceito na importação. A base gera no máximo 10.000 registros por arquivo.",
  },
];

export const blankProject: Project = {
  title: "",
  question: "",
  sources: ["wos", "scopus", "scienceDirect"],
  concepts: [{ id: "concept-1", label: "", terms: "" }],
  searchesConfirmed: false,
  records: [],
  importedFiles: [],
  aiLog: [],
  hitCounts: {},
};

// Limite de conectores booleanos (AND/OR/NOT) por campo, informado pela própria base. Na
// ScienceDirect a busca avançada recusa consultas com mais de 8 ("max 8 per field").
export const CONNECTOR_LIMITS: Partial<Record<SourceId, number>> = { scienceDirect: 8 };

// Com n conceitos há 2^n - 1 combinações; acima de 5 (31 linhas por base) o teste fica impraticável.
export const MAX_COMBINATION_CONCEPTS = 5;
