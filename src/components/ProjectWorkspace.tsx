"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ProjectLibraryDialog } from "@/components/ProjectLibraryDialog";
import { addEntry, deleteEntry, libraryKey, parseLibrary, selectEntry, updateEntry, type Library } from "@/lib/project-library";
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

import { LAST_STEP, steps } from "@/lib/wizard";
import { useProject } from "@/hooks/useProject";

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

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function ProjectWorkspace({ userId, email }: { userId: string; email: string }) {
  const hydrated = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  return hydrated ? <LibraryWorkspace key={userId} userId={userId} email={email} /> : <main className="workspace-loading">Carregando projetos…</main>;
}

function LibraryWorkspace({ userId, email }: { userId: string; email: string }) {
  const key = libraryKey(userId);
  const [loaded] = useState(() => {
    try { return { library: parseLibrary(localStorage.getItem(key), crypto.randomUUID()), error: "" }; }
    catch { return { library: null, error: "Não foi possível restaurar seus projetos. Os dados salvos não foram sobrescritos." }; }
  });
  const [library, setLibrary] = useState(loaded.library);
  const [generation, setGeneration] = useState(0);
  if (!library) return <main className="workspace-loading"><p role="alert">{loaded.error}</p><Link href="/login">Voltar ao login</Link></main>;
  const active = library.items.find(item => item.id === library.activeId)!;
  function replace(next: Library) {
    localStorage.setItem(key, JSON.stringify(next));
    setLibrary(next);
    setGeneration(value => value + 1);
  }
  return <Guide key={`${active.id}:${generation}`} library={library} storageKey={key} email={email} replace={replace} />;
}

function Guide({ library, storageKey, email, replace }: { library: Library; storageKey: string; email: string; replace: (next: Library) => void }) {
  const initial = library.items.find(item => item.id === library.activeId)!;
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showProjects, setShowProjects] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();
  const { project, updateProject, updateConcept, toggleSource, addConcept, removeConcept, setHitCount, logAiRun, addSuggestedConcepts, appendTerm, importFiles } = useProject(initial.project, setError, setNotice);
  const { uniqueRecords, duplicateCount, yearCounts, authorCounts, journalCounts, keywordCounts, authorTotal, yearsWithRecords, selectedSources } = useBibliometricResults(project);
  const { step, furthest, current, headingRef, scrollerRef, goTo, nextStep, previousStep, selectStep } = useWizard(initial, project, uniqueRecords.length, setError, setNotice);
  const snapshot = () => updateEntry(library, { id: initial.id, project, step, furthest });
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(updateEntry(library, { id: initial.id, project, step, furthest }))); }
    catch { queueMicrotask(() => setError("Não foi possível salvar os projetos neste navegador.")); }
  }, [library, storageKey, initial.id, project, step, furthest]);

  function change(transform: (value: Library) => Library) {
    try { replace(transform(snapshot())); }
    catch { setError("Não foi possível salvar a alteração. Seu projeto atual foi mantido."); }
  }
  function newProject() { change(value => addEntry(value, crypto.randomUUID())); }
  function openProject(id: string) { if (id === initial.id) setShowProjects(false); else change(value => selectEntry(value, id)); }
  function removeProject(id: string) {
    if (!window.confirm("Excluir este projeto? Esta ação não pode ser desfeita.")) return;
    change(value => deleteEntry(value, id, crypto.randomUUID()));
  }
  function renameProject(id: string, title: string) {
    if (id === initial.id) { updateProject("title", title); return; }
    change(value => {
      const entry = value.items.find(item => item.id === id)!;
      return updateEntry(value, { ...entry, project: { ...entry.project, title } });
    });
  }
  async function logout() {
    if (loggingOut) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(snapshot()));
      setLoggingOut(true);
      const { error: failure } = await createClient().auth.signOut({ scope: 'local' });
      if (failure) throw failure;
      router.replace('/login'); router.refresh();
    } catch { setError("Não foi possível salvar o projeto ou encerrar a sessão. Tente novamente."); setLoggingOut(false); }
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
        onProjects={() => setShowProjects(true)}
        email={email}
        onLogout={logout}
        loggingOut={loggingOut}
      />

      {showProjects && <ProjectLibraryDialog library={snapshot()} error={error} onClose={() => setShowProjects(false)} onOpen={openProject} onDelete={removeProject} onRename={renameProject} onNew={newProject} />}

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
