import type { BibliographicRecord } from "./types";

// Formato MEDLINE/PubMed (arquivo .nbib gerado em “Send to” → “Citation manager”). Cada campo
// começa com um código de até quatro letras, completado com espaços até a coluna 4, seguido de
// "- " ("TI  - Título", "PMID- 123"). Valores longos continuam nas linhas seguintes, recuadas
// com seis espaços. Registros são separados por linha em branco e começam sempre em PMID.
const MEDLINE_LINE = /^([A-Z][A-Z0-9]{0,3})\s*- ?(.*)$/;

export function looksLikeMedline(text: string) {
  return /^\s*PMID- ?\d+/m.test(text.replace(/^\uFEFF/, "").slice(0, 2000));
}

function parseMedlineBlocks(text: string): Map<string, string[]>[] {
  const records: Map<string, string[]>[] = [];
  let current: Map<string, string[]> | null = null;
  let lastTag = "";

  for (const rawLine of text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/)) {
    const line = rawLine.replace(/\s+$/, "");
    if (!line) continue;
    if (/^\s/.test(rawLine)) {
      const values = current?.get(lastTag);
      if (values) values[values.length - 1] += ` ${line.trim()}`;
      continue;
    }
    const match = MEDLINE_LINE.exec(line);
    if (!match) continue;
    const [, tag, value] = match;
    if (tag === "PMID") {
      if (current) records.push(current);
      current = new Map();
    }
    if (!current) continue;
    const values = current.get(tag) ?? [];
    values.push(value.trim());
    current.set(tag, values);
    lastTag = tag;
  }
  if (current) records.push(current);
  return records;
}

function doiFrom(block: Map<string, string[]>) {
  // O DOI aparece em LID ou AID com o sufixo " [doi]"; os demais identificadores ([pii], [pmc]) são ignorados.
  const tagged = [...(block.get("LID") ?? []), ...(block.get("AID") ?? [])].find((value) =>
    /\[doi\]\s*$/i.test(value),
  );
  return (tagged ?? "").replace(/\s*\[doi\]\s*$/i, "").trim();
}

export function parseMedline(text: string, fileName: string): { records: BibliographicRecord[]; skipped: number } {
  const blocks = parseMedlineBlocks(text);
  if (blocks.length === 0) {
    throw new Error(
      `${fileName}: não encontrei registros no formato do PubMed. Exporte em “Send to” → “Citation manager”.`,
    );
  }
  const records = blocks.flatMap((block) => {
    // Títulos traduzidos para o inglês vêm entre colchetes; sem TI, vale o título original (TT).
    const title = (block.get("TI")?.find(Boolean) ?? block.get("TT")?.find(Boolean) ?? "")
      .replace(/^\[(.*)\]\.?$/, "$1")
      .trim();
    if (!title) return [];
    // AU traz a forma abreviada ("Silva JA"); quando faltam, usa o nome completo (FAU).
    const authors = block.get("AU")?.length ? block.get("AU")! : (block.get("FAU") ?? []);
    // OT = palavras-chave dos autores (equivalem ao KW do RIS). Sem OT, usa os descritores MeSH (MH),
    // sem os qualificadores ("/methods") e sem o asterisco de assunto principal.
    const keywords = block.get("OT")?.length ? block.get("OT")! : (block.get("MH") ?? []).map((term) =>
      term.split("/")[0].replace(/^\*/, "").trim(),
    );
    return [
      {
        title,
        authors: [...new Set(authors.filter(Boolean))],
        year: (block.get("DP")?.[0] ?? "").match(/\b(?:19|20)\d{2}\b/)?.[0] ?? "",
        journal: block.get("JT")?.find(Boolean) ?? block.get("TA")?.find(Boolean) ?? "",
        keywords: [...new Set(keywords.filter(Boolean))],
        doi: doiFrom(block),
      },
    ];
  });
  return { records, skipped: blocks.length - records.length };
}
