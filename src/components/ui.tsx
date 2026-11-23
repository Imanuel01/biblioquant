import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, ChevronDownIcon, InfoIcon } from "./icons";

type Tone = "info" | "warning" | "danger" | "success";

type CalloutProps = {
  tone?: Tone;
  title?: string;
  role?: "alert" | "note" | "status";
  children: ReactNode;
};

// Aviso em linha. O tom define cor e ícone; o texto continua sendo a fonte da informação.
export function Callout({ tone = "info", title, role, children }: CalloutProps) {
  const Icon = tone === "success" ? CheckIcon : tone === "info" ? InfoIcon : AlertIcon;
  return (
    <div className={`callout callout-${tone}`} role={role}>
      <Icon className="callout-icon" />
      <div className="callout-body">
        {title && <strong>{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  );
}

// Explicação que fica recolhida: quem já sabe não vê, quem tem dúvida abre com um clique.
export function Help({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="help">
      <summary>
        <ChevronDownIcon />
        {summary}
      </summary>
      <div className="help-body">{children}</div>
    </details>
  );
}

type CardProps = {
  id: string;
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function Card({ id, title, description, actions, className, children }: CardProps) {
  return (
    <section
      className={`card${className ? ` ${className}` : ""}`}
      aria-labelledby={title ? id : undefined}
    >
      {(title || actions) && (
        <div className="card-head">
          <div className="card-head-text">
            {title && <h2 id={id}>{title}</h2>}
            {description && <p className="card-desc">{description}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </div>
      )}
      <div className="card-body">{children}</div>
    </section>
  );
}

export function Stat({ value, label, hint }: { value: number; label: string; hint?: string }) {
  return (
    <div className="stat">
      <strong className="stat-value">{value.toLocaleString("pt-BR")}</strong>
      <span className="stat-label">{label}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </div>
  );
}

// Caixa de marcação desenhada; o input real fica escondido ao lado, dentro do mesmo <label>.
export function CheckBox() {
  return (
    <span className="checkbox" aria-hidden="true">
      <CheckIcon />
    </span>
  );
}

type SwitchProps = { checked: boolean; onChange: () => void; label: string };

export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} onChange={onChange} />
      <span className="switch-track" aria-hidden="true">
        <span className="switch-thumb" />
      </span>
      <span>{label}</span>
    </label>
  );
}
