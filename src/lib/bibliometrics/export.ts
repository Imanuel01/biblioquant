import type { BibliographicRecord } from "./types";

// Evita que o Excel interprete células iniciadas por =, +, - ou @ como fórmulas.
function safeCell(value: string) {
  const text = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/u.test(value) ? `'${value}` : value;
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
