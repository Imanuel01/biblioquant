"use client";

import { useState } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
} from "@/components/icons";
import { Sidebar } from "@/components/Sidebar";
import { Callout } from "@/components/ui";
import { ProjectStep } from "@/components/steps/ProjectStep";
import { SearchStep } from "@/components/steps/SearchStep";
import { SourcesStep } from "@/components/steps/SourcesStep";
import { ImportStep } from "@/components/steps/ImportStep";
import { ResultsStep } from "@/components/steps/ResultsStep";
import { toCsv, type BibliographicRecord } from "@/lib/bibliometrics";
import { parseSaved } from "@/lib/storage";
import { LAST_STEP, steps } from "@/lib/wizard";
import { useProject } from "@/hooks/useProject";
import { useSavedProject, useProjectStorage } from "@/hooks/useProjectStorage";
import { useWizard } from "@/hooks/useWizard";
import { useBibliometricResults } from "@/hooks/useBibliometricResults";

function downloadCsv(records: BibliographicRecord[]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF", toCsv(records)], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "biblioquant-registros.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

// Lê o progresso salvo só no cliente. Durante a hidratação o snapshot do servidor (undefined) mantém
// o HTML idêntico; em seguida o Guide é remontado já com o estado restaurado, sem efeitos de setState.
export default function Home() {
  const saved = useSavedProject();
  return <Guide key={saved === undefined ? "server" : "client"} saved={saved} />;
}

function Guide({ saved }: { saved: string | undefined }) {
  const [initial] = useState(() => parseSaved(saved));
  const [error, setError] = useState(initial.error);
  const [restoreBlocked, setRestoreBlocked] = useState(Boolean(initial.error));
  const [notice, setNotice] = useState("");
  const { project, resetProject, updateProject, updateConcept, toggleSource, addConcept, removeConcept, setHitCount, logAiRun, addSuggestedConcepts, appendTerm, importFiles } = useProject(initial.project, setError, setNotice);
  const { uniqueRecords, duplicateCount, yearCounts, authorCounts, journalCounts, keywordCounts, authorTotal, yearsWithRecords, selectedSources } = useBibliometricResults(project);
  const { step, furthest, current, headingRef, scrollerRef, goTo, nextStep, previousStep, selectStep, resetWizard } = useWizard(initial, project, uniqueRecords.length, setError, setNotice);
  useProjectStorage(saved !== undefined && !restoreBlocked, project, step, furthest, setError);

  function newProject() {
    const hasWork =
      project.title.trim() ||
      project.question.trim() ||
      project.concepts.some((concept) => concept.label.trim() || concept.terms.trim()) ||
      project.records.length > 0 ||
      Object.keys(project.hitCounts).length > 0 ||
      furthest > 0;
    if (restoreBlocked) {
      if (!window.confirm("Não foi possível restaurar os dados anteriores. Começar um novo projeto substituirá os dados salvos. Deseja continuar?")) return;
    } else if (
      hasWork &&
      !window.confirm("Começar um novo projeto? O progresso atual neste navegador será apagado.")
    ) {
      return;
    }
    resetProject();
    resetWizard();
    setRestoreBlocked(false);
  }

  return (
    <div className="app">
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>

      <Sidebar
        steps={steps}
        step={step}
        furthest={furthest}
        onSelect={selectStep}
        onNewProject={newProject}
      />

      <div className="main">
        <div className="main-scroll" ref={scrollerRef}>
          <main id="conteudo" className="container">
            <header className="page-head">
              <h1 ref={headingRef} tabIndex={-1}>
                {current.title}
              </h1>
            </header>

            <div className="step-body" key={step}>
              {step === 0 && (
                <ProjectStep
                  project={project}
                  updateProject={updateProject}
                  toggleSource={toggleSource}
                />
              )}

              {step === 1 && (
                <SearchStep
                  project={project}
                  logAiRun={logAiRun}
                  addSuggestedConcepts={addSuggestedConcepts}
                  addConcept={addConcept}
                  removeConcept={removeConcept}
                  updateConcept={updateConcept}
                  appendTerm={appendTerm}
                />
              )}

              {step === 2 && (
                <SourcesStep
                  project={project}
                  setHitCount={setHitCount}
                  updateProject={updateProject}
                />
              )}

              {step === 3 && (
                <ImportStep
                  project={project}
                  selectedSources={selectedSources}
                  importFiles={importFiles}
                  uniqueRecords={uniqueRecords}
                  duplicateCount={duplicateCount}
                />
              )}

              {step === 4 && (
                <ResultsStep
                  project={project}
                  selectedSources={selectedSources}
                  uniqueRecords={uniqueRecords}
                  duplicateCount={duplicateCount}
                  yearsWithRecords={yearsWithRecords}
                  authorTotal={authorTotal}
                  yearCounts={yearCounts}
                  authorCounts={authorCounts}
                  journalCounts={journalCounts}
                  keywordCounts={keywordCounts}
                  goTo={goTo}
                  downloadCsv={downloadCsv}
                />
              )}
            </div>
          </main>
        </div>

        <footer className="action-bar">
          <div className="action-inner">
            <div className="feedback-region" aria-live="polite">
              {error && (
                <Callout tone="danger" role="alert">
                  {error}
                </Callout>
              )}
              {!error && notice && <Callout tone="success">{notice}</Callout>}
              {restoreBlocked && (
                <Callout tone="warning" role="note">
                  Salvamento automático suspenso para preservar os dados anteriores. Faça backup antes de iniciar um novo projeto.
                </Callout>
              )}
            </div>

            <nav className="actions" aria-label="Navegação entre etapas">
              <button
                className="btn btn-secondary"
                type="button"
                onClick={previousStep}
                disabled={step === 0}
              >
                <ArrowLeftIcon /> Voltar
              </button>
              {step < LAST_STEP ? (
                <button className="btn btn-primary" type="button" onClick={nextStep}>
                  Continuar <ArrowRightIcon />
                </button>
              ) : (
                <button className="btn btn-secondary" type="button" onClick={() => goTo(0)}>
                  Revisar o projeto
                </button>
              )}
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
