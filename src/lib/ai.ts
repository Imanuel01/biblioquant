import { z } from "zod";

// Versão do prompt usada em src/lib/openai.server.ts. Registrada a cada sugestão para que o
// texto do TCC possa citar exatamente qual instrução gerou cada resultado.
export const PROMPT_VERSION = "2026-11-08.3";

export const QUESTION_MIN = 10;
export const QUESTION_MAX = 1000;

const questionField = z.string().trim().min(QUESTION_MIN).max(QUESTION_MAX);

export const suggestRequestSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("concepts"), question: questionField }),
  z.object({
    mode: z.literal("terms"),
    question: questionField,
    label: z.string().trim().min(2).max(120),
    terms: z.array(z.string().trim().max(120)).max(40),
  }),
]);

export type SuggestRequest = z.infer<typeof suggestRequestSchema>;

export type SuggestedConcept = { label: string; note: string; terms: string[] };
export type AiMeta = { model: string; at: string; promptVersion: string };

export type ConceptsResult = {
  ok: true;
  mode: "concepts";
  meta: AiMeta;
  concepts: SuggestedConcept[];
};
export type TermsResult = { ok: true; mode: "terms"; meta: AiMeta; terms: string[] };

export type FailureCode =
  | "not_configured"
  | "invalid_request"
  | "too_large"
  | "rate_limited"
  | "unauthenticated"
  | "daily_quota"
  | "global_quota"
  | "quota_unavailable"
  | "upstream_auth"
  | "upstream_quota"
  | "upstream_model"
  | "upstream_error"
  | "timeout"
  | "refusal"
  | "bad_output"
  | "network";

export type SuggestFailure = { ok: false; code: FailureCode; message: string };
export type SuggestResponse = ConceptsResult | TermsResult | SuggestFailure;

// Registro de cada uso da IA, guardado no projeto para documentar o processo no trabalho.
export type AiRun = AiMeta & {
  id: string;
  kind: "concepts" | "terms";
  input: string;
  summary: string;
};

// Termos entram em consultas booleanas. Remove tudo que poderia quebrar a estrutura da consulta
// (aspas, parênteses, curingas, etiquetas de campo) ou ser lido como operador.
const FORBIDDEN = /["“”„‟()[\]{}*?=`<>\\;:]/g;
const BARE_OPERATOR = /^(and|or|not|near|pre|w)$/i;
const TERM_MAX = 80;

export function cleanTerm(raw: string): string {
  const text = raw
    .normalize("NFC")
    .replace(/\p{C}/gu, " ")
    .replace(FORBIDDEN, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[-+.,/]+/, "")
    .replace(/[-.,/]+$/, "")
    .trim();
  if (text.length < 2 || text.length > TERM_MAX) return "";
  if (BARE_OPERATOR.test(text)) return "";
  return text;
}

export function cleanTerms(values: string[], existing: string[] = [], max = 10): string[] {
  const seen = new Set(existing.map((term) => term.trim().toLowerCase()));
  const result: string[] = [];
  for (const value of values) {
    const term = cleanTerm(value);
    const key = term.toLowerCase();
    if (!term || seen.has(key)) continue;
    seen.add(key);
    result.push(term);
    if (result.length >= max) break;
  }
  return result;
}

export function cleanLabel(raw: string): string {
  return raw.normalize("NFC").replace(/\p{C}/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export function cleanNote(raw: string): string {
  return raw.normalize("NFC").replace(/\p{C}/gu, " ").replace(/\s+/g, " ").trim().slice(0, 220);
}
