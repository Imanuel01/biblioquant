"use client";

import { DownloadIcon } from "@/components/icons";
import { BarList, YearChart } from "@/components/charts";
import { Section, Stat } from "@/components/ui";
import type { BibliographicRecord, Project, sources } from "@/lib/bibliometrics";

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

type ResultsStepProps = {
  project: Project;
  selectedSources: typeof sources;
  uniqueRecords: BibliographicRecord[];
  duplicateCount: number;
  yearsWithRecords: number;
  authorTotal: number;
  yearCounts: [string, number][];
  authorCounts: [string, number][];
  journalCounts: [string, number][];
  keywordCounts: [string, number][];
  goTo: (target: number) => void;
  downloadCsv: (records: BibliographicRecord[]) => void;
};

export function ResultsStep({
  project,
  selectedSources,
  uniqueRecords,
  duplicateCount,
  yearsWithRecords,
  authorTotal,
  yearCounts,
  authorCounts,
  journalCounts,
  keywordCounts,
  goTo,
  downloadCsv,
}: ResultsStepProps) {
  return (
    <div className="stack">
      <div className="stats">
        <Stat
          value={uniqueRecords.length}
          label={plural(uniqueRecords.length, "único", "únicos")}
        />
        <Stat
          value={duplicateCount}
          label={plural(duplicateCount, "duplicata", "duplicatas")}
        />
        <Stat
          value={yearsWithRecords}
          label={plural(yearsWithRecords, "ano", "anos")}
        />
        <Stat value={authorTotal} label={plural(authorTotal, "autor", "autores")} />
      </div>

      {uniqueRecords.length === 0 ? (
        <div className="empty">
          <strong>Nenhum registro para analisar.</strong>
          <button className="btn btn-secondary" type="button" onClick={() => goTo(3)}>
            Ir para importação
          </button>
        </div>
      ) : (
        <>
          <p className="no-data">Indicadores descritivos dos registros únicos importados. Campos ausentes não entram nas respectivas contagens; variantes de nomes não são unificadas.</p>
          <YearChart series={yearCounts} />
          <div className="chart-grid">
            <BarList id="authors-heading" title="Autores" values={authorCounts} />
            <BarList id="journals-heading" title="Periódicos" values={journalCounts} />
            <BarList id="keywords-heading" title="Palavras-chave" values={keywordCounts} />
          </div>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => downloadCsv(uniqueRecords)}
          >
            <DownloadIcon /> Baixar CSV
          </button>
        </>
      )}

      <Section id="summary-heading" title="Resumo">
        <dl className="summary">
          <div>
            <dt>Projeto</dt>
            <dd>{project.title || "Sem nome"}</dd>
          </div>
          <div>
            <dt>Pergunta</dt>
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
            <dt>Arquivos</dt>
            <dd>{project.importedFiles.join(", ") || "Nenhum"}</dd>
          </div>
          <div>
            <dt>IA</dt>
            <dd>
              {project.aiLog.length === 0 ? (
                "Nenhuma sugestão solicitada."
              ) : (
                <ul className="ai-log">
                  {project.aiLog.map((run) => (
                    <li key={run.id}>
                      {new Date(run.at).toLocaleString("pt-BR")} ·{" "}
                      {run.kind === "concepts" ? "conceitos" : "termos"} · {run.model}:{" "}
                      {run.summary}
                    </li>
                  ))}
                </ul>
              )}
            </dd>
          </div>
        </dl>
      </Section>
    </div>
  );
}
