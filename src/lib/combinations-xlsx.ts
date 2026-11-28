import type { CellObject, Row, SheetData } from "write-excel-file/browser";
import type { CombinationTable } from "./bibliometrics";

const NAVY = "#0A2540";
const LINE = "#CFD9E6";
const FINAL_FILL = "#E6EFFA";
const MUTED = "#4B5D73";

const border: CellObject = { borderStyle: "thin", borderColor: LINE };

function header(value: string): CellObject {
  return {
    ...border,
    value,
    type: String,
    fontWeight: "bold",
    textColor: "#FFFFFF",
    backgroundColor: NAVY,
    align: "center",
    alignVertical: "center",
    wrap: true,
  };
}

function body(value: string, isFinal: boolean, extra: CellObject = {}): CellObject {
  return {
    ...border,
    value,
    type: String,
    alignVertical: "center",
    wrap: true,
    ...(isFinal ? { backgroundColor: FINAL_FILL, fontWeight: "bold" } : {}),
    ...extra,
  };
}

function count(value: number | null, isFinal: boolean): CellObject {
  if (value === null) return body("—", isFinal, { align: "center", textColor: MUTED });
  return {
    ...body("", isFinal, { align: "right" }),
    value,
    type: Number,
    format: "#,##0",
  };
}

function titleRows(title: string, subtitle: string, width: number): Row[] {
  const fill = (cell: CellObject): Row => [cell, ...Array<null>(width - 1).fill(null)];
  return [
    fill({ type: String, value: title, fontWeight: "bold", fontSize: 14, textColor: NAVY, columnSpan: width }),
    fill({ type: String, value: subtitle, fontStyle: "italic", textColor: MUTED, columnSpan: width }),
    [],
  ];
}

export function combinationsWorkbook(table: CombinationTable, projectTitle: string, exportedAt: Date) {
  const width = table.sources.length + 2;
  const subtitle = [
    projectTitle.trim() ? `Projeto: ${projectTitle.trim()}` : "",
    `Exportado em ${exportedAt.toLocaleDateString("pt-BR")}`,
  ]
    .filter(Boolean)
    .join(" · ");

  const results: SheetData = [
    ...titleRows("Teste das combinações de conceitos", subtitle, width),
    [header("Combinação"), header("Conceitos"), ...table.sources.map(header)],
    ...table.rows.map((row): Row => [
      body(row.isFinal ? `${row.code} (final)` : row.code, row.isFinal, { align: "center" }),
      body(row.names, row.isFinal),
      ...row.counts.map((value) => count(value, row.isFinal)),
    ]),
    [],
    [
      {
        value:
          "Números de resultados anotados em cada base. C1, C2… são os conceitos da estratégia de busca; a linha destacada é a consulta final, com todos os conceitos combinados por AND.",
        fontStyle: "italic",
        textColor: MUTED,
        wrap: true,
        columnSpan: width,
        height: 32,
      },
      ...Array<null>(width - 1).fill(null),
    ],
  ];

  const queries: SheetData = [
    ...titleRows("Consultas usadas em cada base", subtitle, 3),
    [header("Combinação"), header("Base"), header("Consulta")],
    ...table.rows.flatMap((row) =>
      table.sources.map((source, index): Row => [
        index === 0
          ? body(row.code, row.isFinal, { align: "center", rowSpan: table.sources.length })
          : null,
        body(source, row.isFinal),
        body(row.queries[index], row.isFinal, { fontFamily: "Consolas" }),
      ]),
    ),
  ];

  return [
    {
      sheet: "Resultados",
      data: results,
      columns: [{ width: 16 }, { width: 46 }, ...table.sources.map(() => ({ width: 18 }))],
      stickyRowsCount: 4,
    },
    {
      sheet: "Consultas",
      data: queries,
      columns: [{ width: 16 }, { width: 18 }, { width: 100 }],
      stickyRowsCount: 4,
    },
  ];
}

export async function downloadCombinationsXlsx(table: CombinationTable, projectTitle: string) {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  await writeExcelFile(combinationsWorkbook(table, projectTitle, new Date()), {
    fontFamily: "Calibri",
    fontSize: 11,
  }).toFile("biblioquant-combinacoes.xlsx");
}
