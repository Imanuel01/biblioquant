"use client";

import { AiAssistant } from "@/components/AiAssistant";
import { ConceptTermSuggest } from "@/components/ConceptTermSuggest";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { Callout } from "@/components/ui";
import type { AiRun, SuggestedConcept } from "@/lib/ai";
import { activeConcepts, type Project } from "@/lib/bibliometrics";

type SearchStepProps = {
  project: Project;
  logAiRun: (run: AiRun) => void;
  addSuggestedConcepts: (items: SuggestedConcept[]) => void;
  addConcept: () => void;
  removeConcept: (id: string) => void;
  updateConcept: (id: string, field: "label" | "terms", value: string) => void;
  appendTerm: (id: string, term: string) => void;
};

export function SearchStep({
  project,
  logAiRun,
  addSuggestedConcepts,
  addConcept,
  removeConcept,
  updateConcept,
  appendTerm,
}: SearchStepProps) {
  return (
    <div className="stack">
      <AiAssistant
        question={project.question}
        onRun={logAiRun}
        onAdd={addSuggestedConcepts}
      />

      <section className="concepts-panel" aria-labelledby="concepts-heading">
        <div className="concepts-panel-head">
          <div>
            <h2 id="concepts-heading">Seus conceitos</h2>
            <p className="field-hint">
              O que entra na consulta. Edite ou remova antes de continuar.
            </p>
          </div>
          <button className="btn btn-secondary btn-sm" type="button" onClick={addConcept}>
            <PlusIcon /> Adicionar
          </button>
        </div>

        <div className="concept-list">
          {project.concepts.map((concept, index) => {
            return (
              <section
                className="concept-row"
                key={concept.id}
                aria-labelledby={`heading-${concept.id}`}
              >
                <div className="concept-row-head">
                  <h3 id={`heading-${concept.id}`}>
                    <span className="concept-index" aria-hidden="true">
                      {index + 1}
                    </span>
                    Conceito {index + 1}
                  </h3>
                  {project.concepts.length > 1 && (
                    <button
                      className="btn btn-ghost btn-sm icon-btn is-danger"
                      type="button"
                      onClick={() => removeConcept(concept.id)}
                      aria-label={`Remover conceito ${index + 1}`}
                      title="Remover"
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
                <div className="field">
                  <label htmlFor={`concept-label-${concept.id}`}>Nome</label>
                  <input
                    id={`concept-label-${concept.id}`}
                    className="input"
                    value={concept.label}
                    onChange={(event) =>
                      updateConcept(concept.id, "label", event.target.value)
                    }
                    placeholder="Ex.: Inteligência artificial"
                  />
                </div>
                <div className="field">
                  <label htmlFor={`concept-terms-${concept.id}`}>Termos</label>
                  <textarea
                    id={`concept-terms-${concept.id}`}
                    className="input textarea"
                    rows={2}
                    value={concept.terms}
                    onChange={(event) =>
                      updateConcept(concept.id, "terms", event.target.value)
                    }
                    placeholder="artificial intelligence; generative AI; machine learning"
                  />
                </div>
                <ConceptTermSuggest
                  question={project.question}
                  label={concept.label}
                  terms={concept.terms}
                  onAddTerm={(term) => appendTerm(concept.id, term)}
                  onRun={logAiRun}
                />
              </section>
            );
          })}
        </div>

        {activeConcepts(project).length >= 4 && (
          <Callout tone="warning" role="note">
            Com {activeConcepts(project).length} conceitos é comum não haver resultados.
            Revise os termos ou remova o conceito menos essencial.
          </Callout>
        )}
      </section>
    </div>
  );
}
