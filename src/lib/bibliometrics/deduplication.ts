import type { BibliographicRecord } from "./types";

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
