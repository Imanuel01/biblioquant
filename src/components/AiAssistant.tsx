"use client";

import { useState } from "react";
import { newRunId, requestSuggestions } from "@/lib/ai-client";
import { QUESTION_MIN, type AiRun, type SuggestedConcept } from "@/lib/ai";
import { CheckIcon, PlusIcon, SparklesIcon } from "./icons";
import { Callout } from "./ui";

type Props = {
  question: string;
  onRun: (run: AiRun) => void;
  onAdd: (concepts: SuggestedConcept[]) => void;
};

export function AiAssistant({ question, onRun, onAdd }: Props) {
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState("");
  const [items, setItems] = useState<SuggestedConcept[]>([]);
  const [added, setAdded] = useState<number[]>([]);
  const [model, setModel] = useState("");
  const ready = question.trim().length >= QUESTION_MIN;

  async function generate() {
    setStatus("loading");
    setError("");
    const result = await requestSuggestions({ mode: "concepts", question: question.trim() });
    if (!result.ok || result.mode !== "concepts") {
      setError(result.ok ? "Resposta inesperada do servidor." : result.message);
      setStatus(items.length > 0 ? "done" : "idle");
      return;
    }
    setItems(result.concepts);
    setAdded([]);
    setModel(result.meta.model);
    setStatus("done");
    onRun({
      ...result.meta,
      id: newRunId(),
      kind: "concepts",
      input: question.trim(),
      summary: result.concepts.map((c) => `${c.label} (${c.terms.length} termos)`).join("; "),
    });
  }

  function add(indexes: number[]) {
    const fresh = indexes.filter((index) => !added.includes(index));
    if (fresh.length === 0) return;
    onAdd(fresh.map((index) => items[index]));
    setAdded((current) => [...current, ...fresh]);
  }

  function discard() {
    setItems([]);
    setAdded([]);
    setStatus("idle");
    setError("");
  }

  const pending = items.map((_, index) => index).filter((index) => !added.includes(index));

  return (
    <section className="ai-row" aria-labelledby="ai-heading">
      <div className="ai-toolbar">
        <div className="ai-toolbar-text">
          <h2 id="ai-heading">
            <SparklesIcon /> Sugerir com IA
          </h2>
          {!ready && (
            <p className="field-hint">Escreva a pergunta na etapa Projeto (mín. {QUESTION_MIN} caracteres).</p>
          )}
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={generate}
          disabled={!ready || status === "loading"}
        >
          {status === "loading" ? "Gerando…" : items.length > 0 ? "Gerar de novo" : "Sugerir"}
        </button>
      </div>

      {error && (
        <Callout tone="danger" role="alert">
          {error}
        </Callout>
      )}

      {items.length > 0 && (
        <div className="ai-suggestions" aria-label="Sugestões da IA">
          <div className="ai-results-head">
            <div className="ai-results-title">
              <strong>Sugestões da IA</strong>
              <span className="badge">{model}</span>
            </div>
            <p className="field-hint">Revise e adicione só o que fizer sentido. Nada entra no projeto sem o seu clique.</p>
            <div className="ai-results-actions">
              {pending.length > 1 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => add(pending)}>
                  <PlusIcon /> Adicionar todos
                </button>
              )}
              <button type="button" className="btn btn-ghost btn-sm" onClick={discard}>
                Descartar
              </button>
            </div>
          </div>
          <ul className="ai-list">
            {items.map((item, index) => {
              const isAdded = added.includes(index);
              return (
                <li className="ai-item" key={`${item.label}-${index}`}>
                  <div className="ai-item-main">
                    <h3>{item.label}</h3>
                    {item.note && <p className="ai-note">{item.note}</p>}
                    <ul className="chips" aria-label={`Termos sugeridos para ${item.label}`}>
                      {item.terms.map((term) => (
                        <li className="chip" key={term}>
                          {term}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-secondary btn-sm${isAdded ? " is-done" : ""}`}
                    onClick={() => add([index])}
                    disabled={isAdded}
                  >
                    {isAdded ? <CheckIcon /> : <PlusIcon />}
                    {isAdded ? "Adicionado" : "Adicionar"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
