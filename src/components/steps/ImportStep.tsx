"use client";

import type { ChangeEvent } from "react";
import { FileIcon, UploadIcon } from "@/components/icons";
import { Help, Section, Stat } from "@/components/ui";
import { recordKey, type BibliographicRecord, type Project, type sources } from "@/lib/bibliometrics";

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

type ImportStepProps = {
  project: Project;
  selectedSources: typeof sources;
  importFiles: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
  clearImported: () => void;
  uniqueRecords: BibliographicRecord[];
  duplicateCount: number;
};

export function ImportStep({
  project,
  selectedSources,
  importFiles,
  clearImported,
  uniqueRecords,
  duplicateCount,
}: ImportStepProps) {
  return (
    <div className="stack">
      <Help summary="Como exportar os resultados">
        <ul>
          {selectedSources.map((source) => (
            <li key={source.id}>
              <b>{source.label}:</b> {source.exportHint}
            </li>
          ))}
        </ul>
      </Help>

      <label className="dropzone">
        <input
          type="file"
          accept=".ris,.nbib,.txt,application/x-research-info-systems"
          multiple
          onChange={importFiles}
        />
        <UploadIcon />
        <strong>Arquivos .ris ou .nbib</strong>
        <span>Clique ou arraste. Vários arquivos ok.</span>
      </label>

      <Help summary="Campos lidos e duplicatas">
        <ul>
          <li>
            <b>Lido:</b> título, autores, ano, periódico, palavras-chave e DOI.
          </li>
          <li>
            <b>Duplicatas:</b> DOI; sem DOI, título + ano + primeiro autor.
          </li>
        </ul>
      </Help>

      {project.importedFiles.length > 0 && (
        <Section
          id="import-summary-heading"
          title="Importação"
          actions={
            <button className="btn btn-secondary btn-sm" type="button" onClick={clearImported}>
              Limpar importação
            </button>
          }
        >
          <div className="stats">
            <Stat
              value={project.records.length}
              label={plural(project.records.length, "lido", "lidos")}
            />
            <Stat
              value={uniqueRecords.length}
              label={plural(uniqueRecords.length, "único", "únicos")}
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
        </Section>
      )}

      {uniqueRecords.length > 0 && (
        <Section id="records-heading" title="Primeiros registros">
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
        </Section>
      )}
    </div>
  );
}
