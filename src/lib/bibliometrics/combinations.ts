import type { Combination, CombinationTable, Concept, Project, SourceId } from "./types";
import { MAX_COMBINATION_CONCEPTS, sources } from "./constants";
import { activeConcepts, buildConceptSearch } from "./search";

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
