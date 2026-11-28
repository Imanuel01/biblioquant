"use client";

import { CheckBox } from "@/components/ui";
import { sources, type Project, type SourceId } from "@/lib/bibliometrics";

type ProjectStepProps = {
  project: Project;
  updateProject: <K extends keyof Project>(field: K, value: Project[K]) => void;
  toggleSource: (id: SourceId) => void;
};

export function ProjectStep({
  project,
  updateProject,
  toggleSource,
}: ProjectStepProps) {
  return (
    <div className="stack">
      <div className="field">
        <label htmlFor="project-title">Nome</label>
        <input
          id="project-title"
          maxLength={500}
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
          maxLength={12000}
          className="input textarea"
          rows={3}
          value={project.question}
          onChange={(event) => updateProject("question", event.target.value)}
          placeholder="Ex.: Como a inteligência artificial generativa tem sido usada no ensino superior?"
        />
      </div>
      <fieldset className="field">
        <legend>Bases</legend>
        <div className="chip-toggles">
          {sources.map((source) => {
            const checked = project.sources.includes(source.id);
            return (
              <label className={`chip-toggle${checked ? " is-checked" : ""}`} key={source.id}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSource(source.id)}
                />
                <CheckBox />
                {source.label}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
