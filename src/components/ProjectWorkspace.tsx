"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CloudProjects, CloudConflict, migrationEntries, supabaseRepository } from "@/lib/cloud-projects";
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

function downloadBackup(library: Library) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(library, null, 2)], {type: 'application/json'}));
  const link = document.createElement('a'); link.href = url; link.download = 'biblioquant-projetos.json'; link.click(); URL.revokeObjectURL(url);
}

function LibraryWorkspace({ userId, email }: { userId: string; email: string }) {
  const key = libraryKey(userId);
  const pendingKey = `${key}:pending-cloud`;
  const activeKey = `${key}:active-cloud`;
  const [store] = useState(() => new CloudProjects(supabaseRepository(createClient(), userId)));
  const [library, setLibrary] = useState<Library | null>(null);
  const [generation, setGeneration] = useState(0);
  const [status, setStatus] = useState('Carregando projetos…');
  const [loadError, setLoadError] = useState(false);
  const [legacy, setLegacy] = useState<Library | null>(null);
  const [recovery, setRecovery] = useState<Library | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const serial = useRef(0);
  const dirty = useRef(false);
  const latest = useRef<Library | null>(null);
  const mounted = useRef(true);
  const loadPromise = useRef<Promise<Library> | null>(null);
  const blocked = useRef(false);
  useEffect(() => {
    let cancelled = false;
    mounted.current = true;
    async function load() {
      try {
        let active: string | null = null;
        try {
          active = sessionStorage.getItem(activeKey);
        } catch { /* session storage unavailable */ }
        let pending: string | null = null;
        try { pending = sessionStorage.getItem(pendingKey); } catch { /* session storage unavailable */ }
        if (pending && !cancelled) setRecovery(parseLibrary(pending, crypto.randomUUID()));
        try {
          const raw = localStorage.getItem(key);
          if (raw && !cancelled) setLegacy(parseLibrary(raw, crypto.randomUUID()));
        } catch { /* do not overwrite invalid legacy data */ }
        loadPromise.current ??= store.load(crypto.randomUUID(), active);
        const loaded = await loadPromise.current;
        if (!cancelled) { setLibrary(loaded); setStatus('Projetos carregados'); }
      } catch { if (!cancelled) { setLoadError(true); setStatus('Não foi possível carregar os projetos da nuvem.'); } }
    }
    void load();
    const guard = (event: BeforeUnloadEvent) => { if (dirty.current) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', guard);
    return () => { cancelled = true; mounted.current = false; if(timer.current) clearTimeout(timer.current); window.removeEventListener('beforeunload',guard); };
  }, [store,key,activeKey,pendingKey]);
  const flush = useCallback(async (next: Library) => {
    if (timer.current) clearTimeout(timer.current);
    const token = ++serial.current;
    latest.current = next;
    dirty.current = true;
    try { sessionStorage.setItem(pendingKey,JSON.stringify(next)); sessionStorage.setItem(activeKey,next.activeId); } catch { /* export remains available */ }
    if (blocked.current) { setStatus('Conflito de edição. Exporte o rascunho e recarregue.'); return false; }
    setStatus('Salvando…');
    try {
      await store.save(next);
      if (serial.current === token) {
        dirty.current = false;
        try { sessionStorage.removeItem(pendingKey); } catch { /* no-op */ }
        if (mounted.current) setStatus('Salvo na nuvem');
      }
      return true;
    } catch (error) {
      if (error instanceof CloudConflict) blocked.current = true;
      if (mounted.current) setStatus(blocked.current ? 'Conflito de edição. Exporte o rascunho e recarregue.' : 'Falha ao salvar. Tente novamente ou exporte o rascunho.');
      return false;
    }
  }, [store,pendingKey,activeKey]);
  const schedule = useCallback((next: Library) => {
    if (timer.current) clearTimeout(timer.current);
    latest.current = next;
    ++serial.current;
    dirty.current = true;
    try { sessionStorage.setItem(pendingKey,JSON.stringify(next)); } catch { /* export remains available */ }
    setStatus(blocked.current ? 'Conflito de edição. Exporte o rascunho e recarregue.' : 'Alterações pendentes…');
    timer.current = setTimeout(() => { void flush(next); }, 700);
  }, [flush,pendingKey]);
  if (!library) return <main className="workspace-loading"><p role="status">{status}</p>{loadError && <><button className="btn btn-secondary" onClick={() => window.location.reload()}>Tentar novamente</button> <Link href="/login">Voltar ao login</Link></>}{recovery && <button className="btn btn-secondary" onClick={() => downloadBackup(recovery)}>Exportar rascunho anterior</button>}</main>;
  if (recovery) return <main className="workspace-loading"><h1>Rascunho não sincronizado</h1><p>Há dados locais de uma sessão anterior. Você pode exportá-los ou recuperar como cópias, sem substituir os projetos da nuvem.</p><button className="btn btn-secondary" onClick={() => downloadBackup(recovery)}>Exportar rascunho</button> <button className="btn btn-primary" onClick={() => {
    const copies = recovery.items.map(item => ({...item,id:crypto.randomUUID()}));
    setRecovery(null); replace({activeId:copies[0].id,items:[...library.items,...copies]});
  }}>Recuperar como cópias</button> <button className="btn btn-secondary" onClick={() => { if(window.confirm('Descartar o rascunho local e continuar com os dados da nuvem?')) { try { sessionStorage.removeItem(pendingKey); } catch { /* no-op */ } setRecovery(null); } }}>Continuar com a nuvem</button></main>;
  const active = library.items.find(item => item.id === library.activeId)!;
  function replace(next: Library) {
    void flush(next);
    setLibrary(next);
    setGeneration(value => value + 1);
  }
  function migrate(current: Library) {
    if (!legacy) return;
    const items = migrationEntries(legacy,current);
    if (!items.length) { setStatus('Os projetos locais já estão presentes na biblioteca atual.'); return; }
    if (!window.confirm(`Importar ${items.length} projeto(s) locais? Os projetos na nuvem não serão sobrescritos.`)) return;
    replace({activeId:items[0].id,items:[...current.items,...items]});
  }
  return <Guide key={`${active.id}:${generation}`} library={library} email={email} replace={replace} schedule={schedule} flush={flush} status={status} onMigrate={legacy ? migrate : undefined} onExport={() => { if(latest.current) downloadBackup(latest.current); }} />;
}

type GuideProps = { library: Library; email: string; replace: (next: Library) => void; schedule: (next: Library) => void; flush: (next: Library) => Promise<boolean>; status: string; onMigrate?: (current: Library) => void; onExport: () => void };
function Guide({ library, email, replace, schedule, flush, status, onMigrate, onExport }: GuideProps) {
  const initial = library.items.find(item => item.id === library.activeId)!;
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showProjects, setShowProjects] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();
  const { project, updateProject, updateConcept, toggleSource, addConcept, removeConcept, setHitCount, logAiRun, addSuggestedConcepts, appendTerm, importFiles, clearImported } = useProject(initial.project, setError, setNotice);
  const { uniqueRecords, duplicateCount, yearCounts, authorCounts, journalCounts, keywordCounts, authorTotal, yearsWithRecords, selectedSources } = useBibliometricResults(project);
  const { step, furthest, current, headingRef, scrollerRef, goTo, nextStep, previousStep, selectStep } = useWizard(initial, project, uniqueRecords.length, setError, setNotice);
  const snapshot = () => updateEntry(library, { id: initial.id, project, step, furthest });
  useEffect(() => {
    schedule(updateEntry(library, { id: initial.id, project, step, furthest }));
  }, [library, schedule, initial.id, project, step, furthest]);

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
      setLoggingOut(true);
      if (!await flush(snapshot())) {
        if (!window.confirm("Há alterações não salvas. Exportar uma cópia do rascunho e sair mesmo assim?")) { setLoggingOut(false); return; }
        downloadBackup(snapshot());
      }
      const { error: failure } = await createClient().auth.signOut({ scope: 'local' });
      if (failure) throw failure;
      router.replace('/login'); router.refresh();
    } catch { setError("Não foi possível salvar o projeto ou encerrar a sessão. Tente novamente."); setLoggingOut(false); }
  }

  return (
    <div className="app" inert={loggingOut}>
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

      {showProjects && <ProjectLibraryDialog library={snapshot()} error={error} onMigrate={onMigrate ? () => onMigrate(snapshot()) : undefined} onClose={() => setShowProjects(false)} onOpen={openProject} onDelete={removeProject} onRename={renameProject} onNew={newProject} />}

      <div className="main">
        <div className="main-scroll" ref={scrollerRef}>
          <main id="conteudo" className="container">
            <header className="page-head">
              <div className="cloud-status" role="status">{status} {status.startsWith('Falha') && <button type="button" className="btn btn-secondary btn-sm" onClick={() => void flush(snapshot())}>Tentar novamente</button>} {(status.startsWith('Falha') || status.startsWith('Conflito')) && <button type="button" className="btn btn-secondary btn-sm" onClick={onExport}>Exportar rascunho</button>}</div>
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
                  clearImported={clearImported}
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
