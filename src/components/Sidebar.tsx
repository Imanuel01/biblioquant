import { AiUsageMeter } from "./AiUsageMeter";
import { PlusIcon } from "./icons";
import { LogoMark } from "./illustrations";

type Props = {
  steps: { label: string }[];
  step: number;
  furthest: number;
  onSelect: (index: number) => void;
  onNewProject: () => void;
  onProjects: () => void;
  email: string;
  onLogout: () => void;
  loggingOut: boolean;
};

export function Sidebar({ steps, step, furthest, onSelect, onNewProject, onProjects, email, onLogout, loggingOut }: Props) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#" aria-label="BiblioQuant, voltar ao início">
        <LogoMark />
        <span>BiblioQuant</span>
      </a>

      <nav className="sidebar-nav" aria-label="Etapas da bibliometria">
        <ol className="steps">
          {steps.map((item, index) => {
            const state = step === index ? "current" : index <= furthest ? "done" : "todo";
            return (
              <li key={item.label} className={`step is-${state}`}>
                <button
                  type="button"
                  className="nav-step"
                  aria-current={state === "current" ? "step" : undefined}
                  disabled={index > furthest}
                  onClick={() => onSelect(index)}
                >
                  <span className="nav-index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="nav-label">{item.label}</span>
                  {state === "done" && <span className="sr-only">(concluída)</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="sidebar-footer">
        <button className="btn btn-secondary btn-sm sidebar-new" type="button" onClick={onNewProject}>
          <PlusIcon /> Novo projeto
        </button>
        <button className="btn btn-secondary btn-sm sidebar-new" type="button" onClick={onProjects}>Meus projetos</button>
        <AiUsageMeter />
        <details className="workspace-account"><summary>Minha conta</summary><p>{email}</p><button className="btn btn-secondary btn-sm" type="button" onClick={onLogout} disabled={loggingOut}>{loggingOut ? "Saindo…" : "Sair da conta"}</button></details>
      </div>
    </aside>
  );
}
