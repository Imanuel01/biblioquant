"use client";

import { CombinationMatrix } from "@/components/CombinationMatrix";
import { CheckBox } from "@/components/ui";
import type { Project } from "@/lib/bibliometrics";

type SourcesStepProps = {
  project: Project;
  setHitCount: (key: string, value: number | null) => void;
  updateProject: <K extends keyof Project>(field: K, value: Project[K]) => void;
};

export function SourcesStep({
  project,
  setHitCount,
  updateProject,
}: SourcesStepProps) {
  return (
    <div className="stack">
      <CombinationMatrix
        project={project}
        sourceIds={project.sources}
        onCount={setHitCount}
      />

      <label className={`confirm-row${project.searchesConfirmed ? " is-checked" : ""}`}>
        <input
          type="checkbox"
          checked={project.searchesConfirmed}
          onChange={(event) => updateProject("searchesConfirmed", event.target.checked)}
        />
        <CheckBox />
        <span>Já fiz as buscas e baixei os resultados</span>
      </label>
    </div>
  );
}
