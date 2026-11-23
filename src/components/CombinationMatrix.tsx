"use client";

import { Fragment, useState } from "react";
import {
  MAX_COMBINATION_CONCEPTS,
  activeConcepts,
  buildConceptSearch,
  combinationsTable,
  hitCountKey,
  matrixCombinations,
  sources,
  type Project,
  type SourceId,
} from "@/lib/bibliometrics";
import { downloadCombinationsXlsx } from "@/lib/combinations-xlsx";
import { CheckIcon, ChevronDownIcon, CopyIcon, DownloadIcon } from "./icons";
import { Callout, Card, Help } from "./ui";

type Props = {
  project: Project;
  sourceIds: SourceId[];
  onCount: (key: string, value: number | null) => void;
};

export function CombinationMatrix({ project, sourceIds, onCount }: Props) {
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  // Linhas abertas ou fechadas pelo usuário. Sem escolha, só a consulta final fica aberta.
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const selected = sources.filter((source) => sourceIds.includes(source.id));
  const combinations = matrixCombinations(project);
  const activeCount = activeConcepts(project).length;

  async function copy(id: string, query: string) {
    try {
      await navigator.clipboard.writeText(query);
      setError("");
      setCopied(id);
      window.setTimeout(() => setCopied((current) => (current === id ? "" : current)), 2200);
    } catch {
      setError("Não foi possível copiar. Abra “Ver consulta” e copie manualmente.");
    }
  }

  async function download() {
    setDownloading(true);
    try {
      await downloadCombinationsXlsx(combinationsTable(project, sourceIds), project.title);
      setError("");
    } catch {
      setError("Não foi possível gerar a planilha. Tente novamente.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card
      id="combinations-heading"
      title="Consultas"
      description="Copie cada consulta, cole na base e anote o total de resultados. A última linha é a consulta final."
      actions={
        combinations.length > 0 ? (
          <button
            className="btn btn-secondary btn-sm"
            type="button"
            onClick={download}
            disabled={downloading}
          >
            <DownloadIcon />
            {downloading ? "Gerando…" : "Baixar tabela (Excel)"}
          </button>
        ) : undefined
      }
    >
      {activeCount > MAX_COMBINATION_CONCEPTS && (
        <Callout tone="warning" role="note">
          Com {activeCount} conceitos, só a consulta final é mostrada. Use até{" "}
          {MAX_COMBINATION_CONCEPTS} para testar as combinações.
        </Callout>
      )}

      {combinations.length === 0 ? (
        <p className="no-data">Preencha os termos dos conceitos para gerar as combinações.</p>
      ) : (
        <>
          <div
            className="table-wrap"
            tabIndex={0}
            role="region"
            aria-label="Combinações de conceitos e resultados por base"
          >
            <table className="data-table combos">
              <thead>
                <tr>
                  <th scope="col">Combinação</th>
                  {selected.map((source) => (
                    <th scope="col" key={source.id}>
                      {source.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {combinations.map((combination, index) => {
                  const isFinal = index === combinations.length - 1;
                  const queries = selected.map((source) => ({
                    source,
                    ...buildConceptSearch(combination.concepts, source.id),
                  }));
                  const isOpen = expanded[combination.key] ?? isFinal;
                  const detailsId = `queries-${combination.key}`;
                  const rowClass = isFinal ? "is-final" : undefined;
                  return (
                    <Fragment key={combination.key}>
                      <tr className={rowClass}>
                        <th scope="row">
                          <div className="combo-head">
                            <span className="combo-code">{combination.code}</span>
                            {isFinal && <span className="badge badge-accent">consulta final</span>}
                          </div>
                          <span className="combo-names">
                            {combination.concepts
                              .map((concept) => concept.label.trim() || "Sem nome")
                              .join(" AND ")}
                          </span>
                          <button
                            type="button"
                            className={`combo-toggle${isOpen ? " is-open" : ""}`}
                            aria-expanded={isOpen}
                            aria-controls={detailsId}
                            onClick={() =>
                              setExpanded((current) => ({ ...current, [combination.key]: !isOpen }))
                            }
                          >
                            <ChevronDownIcon />
                            {isOpen ? "Ocultar" : "Ver consulta"}
                          </button>
                        </th>
                        {queries.map(({ source, query }) => {
                          const key = hitCountKey(source.id, query);
                          const copyId = `${combination.key}|${source.id}`;
                          const done = copied === copyId;
                          return (
                            <td key={source.id}>
                              <div className="combo-cell">
                                <button
                                  type="button"
                                  className={`btn btn-secondary btn-sm icon-btn${done ? " is-done" : ""}`}
                                  onClick={() => copy(copyId, query)}
                                  aria-label={`Copiar consulta ${combination.code} para ${source.label}`}
                                  title="Copiar consulta"
                                >
                                  {done ? <CheckIcon /> : <CopyIcon />}
                                </button>
                                <input
                                  className="input count-input"
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="off"
                                  placeholder="nº"
                                  value={project.hitCounts[key] ?? ""}
                                  onChange={(event) => {
                                    // As bases mostram "1,234" ou "1.234": guarda só os dígitos.
                                    const digits = event.target.value
                                      .replace(/\D/g, "")
                                      .slice(0, 12);
                                    onCount(key, digits ? Number(digits) : null);
                                  }}
                                  aria-label={`Resultados de ${combination.code} na ${source.label}`}
                                />
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                      {isOpen && (
                        <tr
                          className={`combo-details${isFinal ? " is-final" : ""}`}
                          id={detailsId}
                        >
                          <td colSpan={selected.length + 1}>
                            <div className="combo-queries">
                              {queries.map(({ source, query, omitted }) => {
                                const copyId = `${combination.key}|${source.id}|detalhe`;
                                const done = copied === copyId;
                                return (
                                  <div className="combo-query" key={source.id}>
                                    <span className="source-label">{source.label}</span>
                                    <code className="query">{query}</code>
                                    {omitted.length > 0 && (
                                      <small className="field-hint">
                                        Fora pelo limite de conectores: {omitted.join(", ")}
                                      </small>
                                    )}
                                    <div className="combo-query-actions">
                                      <button
                                        type="button"
                                        className={`btn btn-secondary btn-sm${done ? " is-done" : ""}`}
                                        onClick={() => copy(copyId, query)}
                                      >
                                        {done ? <CheckIcon /> : <CopyIcon />}
                                        {done ? "Copiado" : "Copiar"}
                                      </button>
                                      <Help summary="Onde colar">
                                        <ol>
                                          {source.pasteSteps.map((text) => (
                                            <li key={text}>{text}</li>
                                          ))}
                                        </ol>
                                      </Help>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div aria-live="polite">
            {error && (
              <Callout tone="danger" role="alert">
                {error}
              </Callout>
            )}
          </div>

          <p className="note">Use os mesmos filtros em todas as buscas.</p>

          <Help summary="Como exportar os registros em RIS">
            <ul>
              {selected.map((source) => (
                <li key={source.id}>
                  <b>{source.label}:</b> {source.exportHint}
                </li>
              ))}
            </ul>
          </Help>

          <Help summary="Deu erro ou nenhum resultado?">
            <ul>
              <li>
                <b>Use o botão copiar.</b> Selecionar o texto na tela pode levar junto outros textos, e
                a base recusa a busca.
              </li>
              <li>
                <b>Cole na busca avançada</b>, onde <code>TS=</code> e <code>TITLE-ABS-KEY</code>{" "}
                funcionam.
              </li>
              <li>
                <b>Erro de sintaxe:</b> confira parênteses e aspas. Cole um conceito de cada vez para
                achar o problema.
              </li>
              <li>
                <b>Nenhum resultado:</b> a consulta ficou estreita (AND). Na etapa Busca, desmarque o
                conceito menos essencial.
              </li>
            </ul>
          </Help>
        </>
      )}
    </Card>
  );
}
