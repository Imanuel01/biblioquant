import type { Concept, Project, SourceId } from "./types";
import { CONNECTOR_LIMITS } from "./constants";

export function conceptTerms(concept: Concept): string[] {
  return concept.terms
    .split(/[;\n]/)
    .map((term) => term.trim())
    .filter(Boolean);
}

// Conceitos com pelo menos um termo entram na consulta.
export function activeConcepts(project: Project) {
  return project.concepts.filter((concept) => conceptTerms(concept).length > 0);
}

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

export function buildConceptSearch(concepts: Concept[], source: SourceId) {
  let groups = concepts.map(conceptTerms).filter((terms) => terms.length > 0);
  let omitted: string[] = [];
  const limit = CONNECTOR_LIMITS[source];
  if (limit !== undefined) {
    const fitted = fitToConnectorLimit(groups, limit);
    groups = fitted.kept;
    omitted = fitted.omitted;
  }
  // O PubMed não tem um código de campo para a consulta inteira: cada termo recebe [tiab]
  // (título e resumo), que é o equivalente mais próximo de TS= e TITLE-ABS-KEY.
  const format = (term: string) => {
    const quoted = term.includes(" ") ? `"${term.replaceAll('"', "")}"` : term;
    return source === "pubmed" ? `${quoted}[tiab]` : quoted;
  };
  const blocks = groups.map((terms) => `(${terms.map(format).join(" OR ")})`);
  const expression = blocks.join(" AND ");
  let query = expression;
  if (expression) {
    if (source === "wos") query = `TS=(${expression})`;
    else if (source === "scopus") query = `TITLE-ABS-KEY(${expression})`;
  }
  return { query, omitted, limit };
}
