"use client";

import {
  ChangeEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
import type { AiRun, SuggestedConcept } from "@/lib/ai";
import {
  BibliographicRecord,
  Project,
  SourceId,
  STORAGE_KEY,
  blankProject,
  countBy,
  dedupe,
  activeConcepts,
  recordsFromRis,
  sources,
  toCsv,
  yearSeries,
} from "@/lib/bibliometrics";

const LIBRARY_KEY = "biblioquant-projects-v1";

const subscribeNoop = () => () => {};
const getServerSaved = (): string | undefined => undefined;

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LIBRARY_KEY) ?? "";
  } catch {
    return "";
  }
}

type Restored = { project: Project; step: number; furthest: number; error: string };

function parseSaved(saved: string | undefined): Restored {
  const blank = { project: blankProject, step: 0, furthest: 0, error: "" };
  if (!saved) return blank;
  try {
    const parsed = JSON.parse(saved) as {
      project?: Project;
      step?: number;
      furthest?: number;
      activeId?: string;
      items?: { id: string; project: Project; step?: number; furthest?: number }[];
    };
    const clamp = (value: unknown) =>
      typeof value === "number" ? Math.min(LAST_STEP, Math.max(0, Math.trunc(value))) : 0;

    // Compatível com o formato antigo de um único projeto e com a biblioteca multi-projeto.
    const fromLibrary =
      Array.isArray(parsed.items) && parsed.items.length > 0
        ? (parsed.items.find((item) => item.id === parsed.activeId) ?? parsed.items[0])
        : null;
    const project = fromLibrary?.project ?? parsed.project;
    if (!project) return blank;
    const step = clamp(fromLibrary?.step ?? parsed.step);
    return {
      project: { ...blankProject, ...project },
      step,
      furthest: Math.max(step, clamp(fromLibrary?.furthest ?? parsed.furthest)),
      error: "",
    };
  } catch {
    return { ...blank, error: "Não foi possível restaurar o progresso salvo neste navegador." };
  }
}

const steps = [
  { label: "Projeto", title: "Projeto" },
  { label: "Busca", title: "Busca" },
  { label: "Bases", title: "Bases" },
  { label: "Importação", title: "Importação" },
  { label: "Resultados", title: "Resultados" },
];
const LAST_STEP = steps.length - 1;

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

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
  const saved = useSyncExternalStore(subscribeNoop, readSaved, getServerSaved);
  return <Guide key={saved === undefined ? "server" : "client"} saved={saved} />;
}

function Guide({ saved }: { saved: string | undefined }) {
  const [initial] = useState(() => parseSaved(saved));
  const [project, setProject] = useState<Project>(initial.project);
  const [step, setStep] = useState(initial.step);
  const [furthest, setFurthest] = useState(initial.furthest);
  const [error, setError] = useState(initial.error);
  const [notice, setNotice] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const skipFirstFocus = useRef(true);
  const focusConceptId = useRef<string | null>(null);
  const canPersist = saved !== undefined;

  useEffect(() => {
    if (!canPersist) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ project, step, furthest }));
      localStorage.removeItem(LIBRARY_KEY);
    } catch {
      queueMicrotask(() =>
        setError("Não foi possível salvar. O armazenamento local pode estar cheio."),
      );
    }
  }, [canPersist, project, step, furthest]);

  // Leva leitores de tela e teclado ao título da nova etapa.
  useEffect(() => {
    if (skipFirstFocus.current) {
      skipFirstFocus.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  // Depois de adicionar um conceito, leva o cursor direto ao nome dele.
  useEffect(() => {
    const id = focusConceptId.current;
    if (!id) return;
    focusConceptId.current = null;
    const field = document.getElementById(`concept-label-${id}`);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [project.concepts.length]);

  const uniqueRecords = useMemo(() => dedupe(project.records), [project.records]);
  const duplicateCount = project.records.length - uniqueRecords.length;
  const yearCounts = useMemo(() => yearSeries(uniqueRecords), [uniqueRecords]);
  const authorCounts = useMemo(
    () => countBy(uniqueRecords, (record) => record.authors),
    [uniqueRecords],
  );
  const journalCounts = useMemo(
    () => countBy(uniqueRecords, (record) => [record.journal]),
    [uniqueRecords],
  );
  const keywordCounts = useMemo(
    () => countBy(uniqueRecords, (record) => record.keywords),
    [uniqueRecords],
  );
  const authorTotal = useMemo(
    () => new Set(uniqueRecords.flatMap((record) => record.authors)).size,
    [uniqueRecords],
  );
  const yearsWithRecords = yearCounts.filter(([, count]) => count > 0).length;
  const selectedSources = sources.filter((source) => project.sources.includes(source.id));
  const current = steps[step];

  function updateProject<K extends keyof Project>(field: K, value: Project[K]) {
    setProject((existing) => ({ ...existing, [field]: value }));
  }

  function updateConcept(id: string, field: "label" | "terms", value: string) {
    setProject((existing) => ({
      ...existing,
      concepts: existing.concepts.map((concept) =>
        concept.id === id ? { ...concept, [field]: value } : concept,
      ),
    }));
  }

  function canAdvance() {
    if (step === 0) {
      if (!project.title.trim() || !project.question.trim()) {
        setError("Preencha o nome do projeto e a pergunta de pesquisa para continuar.");
        return false;
      }
      if (project.sources.length === 0) {
        setError("Selecione ao menos uma fonte de pesquisa.");
        return false;
      }
    }
    if (step === 1) {
      const filled = project.concepts.filter(
        (concept) => concept.label.trim() && concept.terms.trim(),
      );
      if (filled.length < 2) {
        setError("Preencha pelo menos dois conceitos, cada um com seus termos.");
        return false;
      }
      if (activeConcepts(project).length === 0) {
        setError("Preencha os termos de pelo menos um conceito.");
        return false;
      }
    }
    if (step === 2 && !project.searchesConfirmed) {
      setError("Marque a confirmação depois de executar as buscas e exportar os resultados.");
      return false;
    }
    if (step === 3 && uniqueRecords.length === 0) {
      setError("Importe pelo menos um registro para visualizar os indicadores.");
      return false;
    }
    setError("");
    setNotice("");
    return true;
  }

  function goTo(target: number) {
    setStep(Math.min(LAST_STEP, Math.max(0, target)));
    scrollerRef.current?.scrollTo({ top: 0 });
  }

  function nextStep() {
    if (!canAdvance()) return;
    const target = Math.min(LAST_STEP, step + 1);
    setFurthest((reached) => Math.max(reached, target));
    goTo(target);
  }

  function previousStep() {
    setError("");
    setNotice("");
    goTo(step - 1);
  }

  function selectStep(index: number) {
    setError("");
    setNotice("");
    goTo(index);
  }

  function newProject() {
    const hasWork =
      project.title.trim() ||
      project.question.trim() ||
      project.concepts.some((concept) => concept.label.trim() || concept.terms.trim()) ||
      project.records.length > 0 ||
      Object.keys(project.hitCounts).length > 0 ||
      furthest > 0;
    if (
      hasWork &&
      !window.confirm("Começar um novo projeto? O progresso atual neste navegador será apagado.")
    ) {
      return;
    }
    setProject({
      ...blankProject,
      concepts: [{ id: `concept-${Date.now()}`, label: "", terms: "" }],
    });
    setStep(0);
    setFurthest(0);
    setError("");
    setNotice("");
  }

  function toggleSource(id: SourceId) {
    setProject((existing) => ({
      ...existing,
      sources: existing.sources.includes(id)
        ? existing.sources.filter((source) => source !== id)
        : [...existing.sources, id],
    }));
  }

  function addConcept() {
    const id = `concept-${Date.now()}`;
    focusConceptId.current = id;
    setProject((existing) => ({
      ...existing,
      concepts: [...existing.concepts, { id, label: "", terms: "" }],
    }));
  }

  function removeConcept(id: string) {
    setProject((existing) => ({
      ...existing,
      concepts: existing.concepts.filter((concept) => concept.id !== id),
    }));
  }

  function setHitCount(key: string, value: number | null) {
    setProject((existing) => {
      const hitCounts = { ...existing.hitCounts };
      if (value === null) delete hitCounts[key];
      else hitCounts[key] = value;
      return { ...existing, hitCounts };
    });
  }

  function logAiRun(run: AiRun) {
    setProject((existing) => ({ ...existing, aiLog: [...existing.aiLog, run] }));
  }

  // Usa primeiro os conceitos ainda vazios; só cria novos quando não houver espaço.
  function addSuggestedConcepts(items: SuggestedConcept[]) {
    setProject((existing) => {
      const concepts = [...existing.concepts];
      items.forEach((item, index) => {
        const terms = item.terms.join("; ");
        const emptyAt = concepts.findIndex((c) => !c.label.trim() && !c.terms.trim());
        if (emptyAt >= 0) {
          concepts[emptyAt] = { ...concepts[emptyAt], label: item.label, terms };
        } else {
          concepts.push({ id: `concept-${Date.now()}-${index}`, label: item.label, terms });
        }
      });
      return { ...existing, concepts };
    });
  }

  function appendTerm(id: string, term: string) {
    setProject((existing) => ({
      ...existing,
      concepts: existing.concepts.map((concept) =>
        concept.id === id
          ? {
              ...concept,
              terms: concept.terms.trim()
                ? `${concept.terms.trim().replace(/[;\s]+$/, "")}; ${term}`
                : term,
            }
          : concept,
      ),
    }));
  }

  async function importFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setError("");
    setNotice("");
    const incoming: BibliographicRecord[] = [];
    const names: string[] = [];
    try {
      for (const file of files) {
        if (!/\.ris$/i.test(file.name)) {
          throw new Error(
            `${file.name}: formato não aceito. Importe arquivos .ris, exportados das bases com a opção “RIS”.`,
          );
        }
        incoming.push(...recordsFromRis(await file.text(), file.name));
        names.push(file.name);
      }
      if (incoming.length === 0) throw new Error("Os arquivos não contêm registros com título.");
      setProject((existing) => ({
        ...existing,
        records: [...existing.records, ...incoming],
        importedFiles: [...new Set([...existing.importedFiles, ...names])],
      }));
      setNotice(
        `${incoming.length} ${plural(incoming.length, "registro importado", "registros importados")}.`,
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Falha inesperada ao ler os arquivos.");
    } finally {
      event.target.value = "";
    }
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
