import type { AiRun } from "../ai";

export type SourceId = "wos" | "scopus" | "scienceDirect" | "pubmed";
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

export type Combination = {
  key: string;
  // Rótulo curto como "C1 + C3", com o número que o conceito tem na etapa de busca.
  code: string;
  concepts: Concept[];
};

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
