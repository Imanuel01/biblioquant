import type { BibliographicRecord } from "./types";

export function countBy(
  records: BibliographicRecord[],
  getValues: (record: BibliographicRecord) => string[],
  limit = 6,
) {
  const counts = new Map<string, number>();
  records.forEach((record) =>
    new Set(getValues(record).map((value) => value.trim()).filter(Boolean))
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
    if (/^(?:19|20)\d{2}$/.test(record.year)) counts.set(year, (counts.get(year) ?? 0) + 1);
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
