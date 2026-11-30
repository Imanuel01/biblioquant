import type { BibliographicRecord } from "./types";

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

  for (const rawLine of text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/)) {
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

export function parseRis(text: string, fileName: string): { records: BibliographicRecord[]; skipped: number } {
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

  const records = blocks.flatMap((block) => {
    const title = first(block, RIS_FIELDS.title);
    if (!title) return [];
    return [
      {
        title,
        authors: [...new Set(all(block, RIS_FIELDS.authors).filter(Boolean))],
        year: first(block, RIS_FIELDS.year).match(/\b(?:19|20)\d{2}\b/)?.[0] ?? "",
        journal: first(block, RIS_FIELDS.journal),
        keywords: all(block, RIS_FIELDS.keywords)
          .flatMap((value) => value.split(/\s*;\s*/))
          .filter(Boolean),
        doi: doiFrom(block),
      },
    ];
  });
  return { records, skipped: blocks.length - records.length };
}

export function recordsFromRis(text: string, fileName: string): BibliographicRecord[] {
  return parseRis(text, fileName).records;
}
