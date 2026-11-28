import { useMemo } from "react";
import { countBy, dedupe, sources, yearSeries, type Project } from "@/lib/bibliometrics";

export function useBibliometricResults(project: Project) {
  const uniqueRecords = useMemo(() => dedupe(project.records), [project.records]);
  const duplicateCount = project.records.length - uniqueRecords.length;
  const yearCounts = useMemo(() => yearSeries(uniqueRecords), [uniqueRecords]);
  const authorCounts = useMemo(
    () => countBy(uniqueRecords, (record) => record.authors),
    [uniqueRecords],
  );
  const journalCounts = useMemo(
    () => countBy(uniqueRecords, (record) => [record.journal]),
    [uniqueRecords],
  );
  const keywordCounts = useMemo(
    () => countBy(uniqueRecords, (record) => record.keywords),
    [uniqueRecords],
  );
  const authorTotal = useMemo(
    () => new Set(uniqueRecords.flatMap((record) => record.authors.map((author) => author.trim()).filter(Boolean))).size,
    [uniqueRecords],
  );
  const yearsWithRecords = yearCounts.filter(([, count]) => count > 0).length;
  const selectedSources = sources.filter((source) => project.sources.includes(source.id));
  return { uniqueRecords, duplicateCount, yearCounts, authorCounts, journalCounts, keywordCounts, authorTotal, yearsWithRecords, selectedSources };
}
