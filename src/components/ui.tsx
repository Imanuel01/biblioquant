import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, ChevronDownIcon, InfoIcon } from "./icons";

type Tone = "info" | "warning" | "danger" | "success";

type CalloutProps = {
  tone?: Tone;
  title?: string;
  role?: "alert" | "note" | "status";
  children: ReactNode;
};

// Só para erro/sucesso reais no caminho principal; avisos longos vão em Help.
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

type SectionProps = {
  id: string;
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

// Agrupa conteúdo com tipografia, sem caixa/borda de card.
export function Section({ id, title, description, actions, className, children }: SectionProps) {
  return (
    <section
      className={`section${className ? ` ${className}` : ""}`}
      aria-labelledby={title ? id : undefined}
    >
      {(title || actions) && (
        <div className="section-head">
          <div className="section-head-text">
            {title && <h2 id={id}>{title}</h2>}
            {description && <p className="section-desc">{description}</p>}
          </div>
          {actions && <div className="section-actions">{actions}</div>}
        </div>
      )}
      <div className="section-body">{children}</div>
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

export function CheckBox() {
  return (
    <span className="checkbox" aria-hidden="true">
      <CheckIcon />
    </span>
  );
}
