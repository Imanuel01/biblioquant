import { CheckIcon } from "./icons";
import { LogoMark } from "./illustrations";

type Props = {
  steps: { label: string }[];
  step: number;
  furthest: number;
  onSelect: (index: number) => void;
};

export function Sidebar({ steps, step, furthest, onSelect }: Props) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#" aria-label="BiblioQuant, voltar ao início">
        <LogoMark />
        <span>BiblioQuant</span>
      </a>

      <nav className="sidebar-nav" aria-label="Etapas da bibliometria">
        <p className="nav-title">Etapas</p>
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
                  <span className="nav-marker" aria-hidden="true">
                    {state === "done" ? <CheckIcon /> : index + 1}
                  </span>
                  <span className="nav-label">{item.label}</span>
                  {state === "done" && <span className="sr-only">(concluída)</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
}
