"use client";

import { useState } from "react";
import { newRunId, requestSuggestions } from "@/lib/ai-client";
import { QUESTION_MIN, type AiRun } from "@/lib/ai";
import { PlusIcon, SparklesIcon } from "./icons";
import { Callout } from "./ui";

type Props = {
  question: string;
  label: string;
  terms: string;
  onAddTerm: (term: string) => void;
  onRun: (run: AiRun) => void;
};

export function ConceptTermSuggest({ question, label, terms, onAddTerm, onRun }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const ready = question.trim().length >= QUESTION_MIN && label.trim().length >= 2;

  async function suggest() {
    setLoading(true);
    setError("");
    const existing = terms
      .split(/[;\n]/)
      .map((term) => term.trim())
      .filter(Boolean)
      .slice(0, 40);
    const result = await requestSuggestions({
      mode: "terms",
      question: question.trim(),
      label: label.trim(),
      terms: existing,
    });
    setLoading(false);
    if (!result.ok || result.mode !== "terms") {
      setError(result.ok ? "Resposta inesperada do servidor." : result.message);
      return;
    }
    setSuggestions(result.terms);
    if (result.terms.length === 0) setError("A IA não encontrou termos novos para este conceito.");
    onRun({
      ...result.meta,
      id: newRunId(),
      kind: "terms",
      input: label.trim(),
      summary: `${result.terms.length} termos sugeridos para “${label.trim()}”`,
    });
  }

  return (
    <div className="term-suggest">
      <div className="term-suggest-bar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={suggest}
          disabled={!ready || loading}
        >
          <SparklesIcon /> {loading ? "Buscando termos…" : "Sugerir mais termos com IA"}
        </button>
        {!ready && <span className="field-hint">Preencha o nome do conceito para usar.</span>}
      </div>
      <div aria-live="polite">
        {error && (
          <Callout tone="danger" role="alert">
            {error}
          </Callout>
        )}
      </div>
      {suggestions.length > 0 && (
        <div className="term-suggest-list">
          <p className="field-hint">Clique num termo para adicioná-lo.</p>
          <ul className="chips">
            {suggestions.map((term) => (
              <li key={term}>
                <button
                  type="button"
                  className="chip chip-button"
                  onClick={() => {
                    onAddTerm(term);
                    setSuggestions((current) => current.filter((item) => item !== term));
                  }}
                >
                  <PlusIcon /> {term}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSuggestions([])}>
            Descartar sugestões
          </button>
        </div>
      )}
    </div>
  );
}
