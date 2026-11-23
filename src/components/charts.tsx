import { Section } from "./ui";

export function YearChart({ series }: { series: [string, number][] }) {
  if (series.length === 0) {
    return (
      <Section id="year-chart-heading" title="Publicações por ano">
        <p className="no-data">Nenhum registro importado trouxe o ano de publicação.</p>
      </Section>
    );
  }
  const max = Math.max(...series.map(([, count]) => count));
  const labelEvery = Math.ceil(series.length / 10);
  return (
    <Section id="year-chart-heading" title="Publicações por ano">
      <div className="columns" role="list">
        {series.map(([year, count], index) => (
          <div className="column" role="listitem" key={year} aria-label={`${year}: ${count}`}>
            <span className="column-count">{count > 0 ? count : ""}</span>
            <span
              className="column-bar"
              style={{ height: `${count === 0 ? 3 : Math.max(8, Math.round((count / max) * 140))}px` }}
            />
            <span className="column-year">{index % labelEvery === 0 ? year : ""}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function BarList({
  id,
  title,
  values,
}: {
  id: string;
  title: string;
  values: [string, number][];
}) {
  const max = values[0]?.[1] ?? 1;
  return (
    <Section id={id} title={title}>
      {values.length === 0 ? (
        <p className="no-data">Os arquivos importados não trazem este campo.</p>
      ) : (
        <ol className="bars">
          {values.map(([label, count], index) => (
            <li key={label}>
              <span className="bar-rank" aria-hidden="true">
                {index + 1}
              </span>
              <div className="bar-body">
                <div className="bar-line">
                  <span title={label}>{label}</span>
                  <b>{count}</b>
                </div>
                <div className="bar-track">
                  <span style={{ width: `${Math.max(6, (count / max) * 100)}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
