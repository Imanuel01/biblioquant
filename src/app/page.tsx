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
  DownloadIcon,
  FileIcon,
  PlusIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/icons";
import { AiAssistant } from "@/components/AiAssistant";
import { CombinationMatrix } from "@/components/CombinationMatrix";
import { ConceptTermSuggest } from "@/components/ConceptTermSuggest";
import { Sidebar } from "@/components/Sidebar";
import { BarList, YearChart } from "@/components/charts";
import { Callout, Card, CheckBox, Help, Stat, Switch } from "@/components/ui";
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
  recordKey,
  recordsFromRis,
  sources,
  toCsv,
  yearSeries,
} from "@/lib/bibliometrics";

const subscribeNoop = () => () => {};
const getServerSaved = (): string | undefined => undefined;

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

type Restored = { project: Project; step: number; furthest: number; error: string };

function parseSaved(saved: string | undefined): Restored {
  const blank = { project: blankProject, step: 0, furthest: 0, error: "" };
  if (!saved) return blank;
  try {
    const parsed = JSON.parse(saved) as { project?: Project; step?: number; furthest?: number };
    if (!parsed.project) return blank;
    const clamp = (value: unknown) =>
      typeof value === "number" ? Math.min(LAST_STEP, Math.max(0, Math.trunc(value))) : 0;
    const step = clamp(parsed.step);
    return {
      project: { ...blankProject, ...parsed.project },
      step,
      furthest: Math.max(step, clamp(parsed.furthest)),
      error: "",
    };
  } catch {
    return { ...blank, error: "Não foi possível restaurar o progresso salvo neste navegador." };
  }
}

const steps = [
  {
    label: "Projeto",
    title: "Dados do projeto",
    lead: "Nome, pergunta de pesquisa e bases.",
  },
  {
    label: "Busca",
    title: "Estratégia de busca",
    lead: "Defina os conceitos e seus termos, de preferência também em inglês.",
  },
  {
    label: "Bases",
    title: "Pesquisa nas bases",
    lead: "Cole as consultas nas bases, anote os resultados e exporte em RIS.",
  },
  {
    label: "Importação",
    title: "Importação",
    lead: "Envie os arquivos .ris. Eles são lidos no seu navegador.",
  },
  {
    label: "Resultados",
    title: "Resultados",
    lead: "Indicadores dos registros importados, sem duplicatas.",
  },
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
        setError("Deixe pelo menos um conceito marcado em “Usar na consulta”.");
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

  function toggleConcept(id: string) {
    setProject((existing) => ({
      ...existing,
      concepts: existing.concepts.map((concept) =>
        concept.id === id ? { ...concept, included: concept.included === false } : concept,
      ),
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

      <Sidebar steps={steps} step={step} furthest={furthest} onSelect={selectStep} />

      <div className="main">
        <div className="main-scroll" ref={scrollerRef}>
          <main id="conteudo" className="container">
            <header className="page-head">
              <p className="eyebrow">
                Etapa {step + 1} de {steps.length}
              </p>
              <h1 ref={headingRef} tabIndex={-1}>
                {current.title}
              </h1>
              <p className="lead">{current.lead}</p>
            </header>

            <div className="step-body" key={step}>
              {step === 0 && (
                <>
                  <Card id="project-info-heading">
                    <div className="field">
                      <label htmlFor="project-title">Nome do projeto</label>
                      <input
                        id="project-title"
                        className="input"
                        value={project.title}
                        onChange={(event) => updateProject("title", event.target.value)}
                        placeholder="Ex.: Inteligência artificial na educação"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="research-question">Pergunta de pesquisa</label>
                      <textarea
                        id="research-question"
                        className="input textarea"
                        rows={3}
                        value={project.question}
                        onChange={(event) => updateProject("question", event.target.value)}
                        placeholder="Ex.: Como a inteligência artificial generativa tem sido usada no ensino superior?"
                      />
                      <p className="field-hint">Com suas palavras. Dá para ajustar depois.</p>
                    </div>
                    <fieldset className="field">
                      <legend>Bases de pesquisa</legend>
                      <div className="choice-grid">
                        {sources.map((source) => {
                          const checked = project.sources.includes(source.id);
                          return (
                            <label
                              className={`choice${checked ? " is-checked" : ""}`}
                              key={source.id}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleSource(source.id)}
                              />
                              <CheckBox />
                              <span className="choice-text">
                                <strong>{source.label}</strong>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  </Card>
                </>
              )}

              {step === 1 && (
                <>
                  <p className="note rule-line">
                    Termos do mesmo conceito: <span className="op">OR</span> · Entre conceitos:{" "}
                    <span className="op">AND</span> · Use 2 ou 3 conceitos.
                  </p>

                  <AiAssistant
                    question={project.question}
                    onRun={logAiRun}
                    onAdd={addSuggestedConcepts}
                  />

                  {project.concepts.map((concept, index) => {
                    const off = concept.included === false;
                    return (
                      <section
                        className={`card concept${off ? " is-off" : ""}`}
                        key={concept.id}
                        aria-labelledby={`heading-${concept.id}`}
                      >
                        <div className="card-head">
                          <div className="concept-title">
                            <span className="concept-badge" aria-hidden="true">
                              C{index + 1}
                            </span>
                            <h2 id={`heading-${concept.id}`}>Conceito {index + 1}</h2>
                          </div>
                          <div className="card-actions">
                            <Switch
                              checked={!off}
                              onChange={() => toggleConcept(concept.id)}
                              label="Usar na consulta"
                            />
                            {project.concepts.length > 2 && (
                              <button
                                className="btn btn-ghost btn-sm icon-btn is-danger"
                                type="button"
                                onClick={() => removeConcept(concept.id)}
                                aria-label={`Remover conceito ${index + 1}`}
                                title="Remover conceito"
                              >
                                <TrashIcon />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="card-body">
                          <div className="field">
                            <label htmlFor={`concept-label-${concept.id}`}>Nome do conceito</label>
                            <input
                              id={`concept-label-${concept.id}`}
                              className="input"
                              value={concept.label}
                              onChange={(event) => updateConcept(concept.id, "label", event.target.value)}
                              placeholder="Ex.: Inteligência artificial"
                            />
                          </div>
                          <div className="field">
                            <label htmlFor={`concept-terms-${concept.id}`}>Termos e sinônimos</label>
                            <textarea
                              id={`concept-terms-${concept.id}`}
                              className="input textarea"
                              rows={2}
                              value={concept.terms}
                              onChange={(event) => updateConcept(concept.id, "terms", event.target.value)}
                              aria-describedby={`concept-hint-${concept.id}`}
                              placeholder="Ex.: artificial intelligence; generative AI; machine learning"
                            />
                            <p className="field-hint" id={`concept-hint-${concept.id}`}>
                              Separe com ponto e vírgula, os mais importantes primeiro.
                            </p>
                          </div>
                          <ConceptTermSuggest
                            question={project.question}
                            label={concept.label}
                            terms={concept.terms}
                            onAddTerm={(term) => appendTerm(concept.id, term)}
                            onRun={logAiRun}
                          />
                        </div>
                      </section>
                    );
                  })}

                  <button className="add-concept" type="button" onClick={addConcept}>
                    <PlusIcon /> Adicionar outro conceito
                  </button>

                  {activeConcepts(project).length >= 4 && (
                    <Callout tone="warning" role="note">
                      Com {activeConcepts(project).length} conceitos é comum não haver resultados.
                      Desmarque o menos essencial em “Usar na consulta”.
                    </Callout>
                  )}
                </>
              )}

              {step === 2 && (
                <>
                  <CombinationMatrix
                    project={project}
                    sourceIds={project.sources}
                    onCount={setHitCount}
                  />

                  <label className={`choice${project.searchesConfirmed ? " is-checked" : ""}`}>
                    <input
                      type="checkbox"
                      checked={project.searchesConfirmed}
                      onChange={(event) => updateProject("searchesConfirmed", event.target.checked)}
                    />
                    <CheckBox />
                    <span className="choice-text">
                      <strong>Já fiz as buscas e baixei os resultados</strong>
                    </span>
                  </label>
                </>
              )}

              {step === 3 && (
                <>
                  <label className="dropzone">
                    <input
                      type="file"
                      accept=".ris,application/x-research-info-systems"
                      multiple
                      onChange={importFiles}
                    />
                    <span className="dropzone-icon">
                      <UploadIcon />
                    </span>
                    <strong>Escolher arquivos .ris</strong>
                    <span>ou arraste aqui. Pode enviar vários.</span>
                  </label>

                  <Help summary="O que é lido e como as duplicatas são removidas">
                    <ul>
                      <li>
                        <b>Lido de cada registro:</b> título (obrigatório), autores, ano, periódico,
                        palavras-chave e DOI.
                      </li>
                      <li>
                        <b>Duplicatas:</b> pelo DOI ou, sem DOI, por título, ano e primeiro autor.
                        Repetidos entre lotes e entre bases também saem.
                      </li>
                    </ul>
                  </Help>

                  {project.importedFiles.length > 0 && (
                    <Card id="import-summary-heading" title="Resumo da importação">
                      <div className="stats">
                        <Stat
                          value={project.records.length}
                          label={plural(project.records.length, "registro lido", "registros lidos")}
                        />
                        <Stat
                          value={uniqueRecords.length}
                          label={plural(uniqueRecords.length, "registro único", "registros únicos")}
                        />
                        <Stat
                          value={duplicateCount}
                          label={plural(duplicateCount, "duplicata", "duplicatas")}
                        />
                      </div>
                      <ul className="file-list">
                        {project.importedFiles.map((name) => (
                          <li key={name}>
                            <FileIcon /> {name}
                          </li>
                        ))}
                      </ul>
                    </Card>
                  )}

                  {uniqueRecords.length > 0 && (
                    <Card id="records-heading" title="Primeiros registros">
                      <div
                        className="table-wrap"
                        tabIndex={0}
                        role="region"
                        aria-label="Tabela com os primeiros registros"
                      >
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th scope="col">Título</th>
                              <th scope="col">Ano</th>
                              <th scope="col">Autores</th>
                              <th scope="col">DOI</th>
                            </tr>
                          </thead>
                          <tbody>
                            {uniqueRecords.slice(0, 5).map((record, index) => (
                              <tr key={`${recordKey(record)}-${index}`}>
                                <td>{record.title}</td>
                                <td>{record.year || "—"}</td>
                                <td>{record.authors.join(", ") || "—"}</td>
                                <td>{record.doi || "—"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  )}

                </>
              )}

              {step === 4 && (
                <>
                  <div className="stats">
                    <Stat
                      value={uniqueRecords.length}
                      label={plural(uniqueRecords.length, "registro único", "registros únicos")}
                      hint={`${project.records.length} ${plural(project.records.length, "registro lido", "registros lidos")}`}
                    />
                    <Stat
                      value={duplicateCount}
                      label={plural(duplicateCount, "duplicata", "duplicatas")}
                      hint="fora dos indicadores"
                    />
                    <Stat
                      value={yearsWithRecords}
                      label={plural(yearsWithRecords, "ano com registros", "anos com registros")}
                      hint="com ano identificado"
                    />
                    <Stat
                      value={authorTotal}
                      label={plural(authorTotal, "autor", "autores")}
                      hint="nomes como exportados"
                    />
                  </div>

                  {uniqueRecords.length === 0 ? (
                    <div className="empty">
                      <strong>Ainda não há registros para analisar.</strong>
                      <p>Volte à etapa de importação e selecione ao menos um arquivo RIS.</p>
                      <button className="btn btn-secondary" type="button" onClick={() => goTo(3)}>
                        Ir para a importação
                      </button>
                    </div>
                  ) : (
                    <>
                      <YearChart series={yearCounts} />
                      <div className="chart-grid">
                        <BarList id="authors-heading" title="Autores mais frequentes" values={authorCounts} />
                        <BarList id="journals-heading" title="Periódicos mais frequentes" values={journalCounts} />
                        <BarList id="keywords-heading" title="Palavras-chave mais frequentes" values={keywordCounts} />
                      </div>

                      <div className="matrix-footer">
                        <button
                          className="btn btn-primary"
                          type="button"
                          onClick={() => downloadCsv(uniqueRecords)}
                        >
                          <DownloadIcon /> Baixar CSV dos registros únicos
                        </button>
                        <p className="note">
                          Os números descrevem só o que foi importado. Frequência não mede qualidade.
                        </p>
                      </div>
                    </>
                  )}

                  <Card id="summary-heading" title="Resumo do projeto">
                    <dl className="summary">
                      <div>
                        <dt>Projeto</dt>
                        <dd>{project.title || "Sem nome"}</dd>
                      </div>
                      <div>
                        <dt>Pergunta de pesquisa</dt>
                        <dd>{project.question || "Não informada"}</dd>
                      </div>
                      <div>
                        <dt>Bases</dt>
                        <dd>
                          {selectedSources.map((source) => source.label).join(", ") ||
                            "Nenhuma selecionada"}
                        </dd>
                      </div>
                      <div>
                        <dt>Arquivos importados</dt>
                        <dd>{project.importedFiles.join(", ") || "Nenhum"}</dd>
                      </div>
                      <div>
                        <dt>Uso de IA</dt>
                        <dd>
                          {project.aiLog.length === 0 ? (
                            "Nenhuma sugestão da IA foi solicitada."
                          ) : (
                            <ul className="ai-log">
                              {project.aiLog.map((run) => (
                                <li key={run.id}>
                                  {new Date(run.at).toLocaleString("pt-BR")} ·{" "}
                                  {run.kind === "concepts" ? "conceitos" : "termos"} · modelo{" "}
                                  {run.model} (prompt {run.promptVersion}): {run.summary}
                                </li>
                              ))}
                            </ul>
                          )}
                        </dd>
                      </div>
                    </dl>
                  </Card>
                </>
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
