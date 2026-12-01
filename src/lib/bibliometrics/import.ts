import { looksLikeMedline, parseMedline } from "./medline";
import { parseRis } from "./ris";

// Extensões aceitas na importação: .ris (Web of Science, Scopus, ScienceDirect) e .nbib (PubMed).
// O .txt também é aceito porque o PubMed exporta o mesmo formato como texto em “Save” → “PubMed”.
export const IMPORT_EXTENSIONS = /\.(ris|nbib|txt)$/i;

// Escolhe o leitor pelo conteúdo, não só pela extensão: um .txt pode ser RIS ou MEDLINE.
export function parseBibliographicFile(text: string, fileName: string) {
  if (/\.nbib$/i.test(fileName) || looksLikeMedline(text)) return parseMedline(text, fileName);
  return parseRis(text, fileName);
}
