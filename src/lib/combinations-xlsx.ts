import type { CellObject, Row, SheetData } from "write-excel-file/browser";
import type { CombinationTable } from "./bibliometrics";

const line: CellObject = { bottomBorderStyle: "thin", bottomBorderColor: "#000000" };

const grid: CellObject = {
  ...line,
  topBorderStyle: "thin", topBorderColor: "#000000",
  leftBorderStyle: "thin", leftBorderColor: "#000000",
  rightBorderStyle: "thin", rightBorderColor: "#000000",
};

function header(value: string): CellObject {
  return { ...line, topBorderStyle: "thin", topBorderColor: "#000000", value, type: String, fontWeight: "bold", align: "center", alignVertical: "center", wrap: true, height: 32 };
}

function body(value: string, isFinal: boolean, extra: CellObject = {}): CellObject {
  return { value, type: String, alignVertical: "center", wrap: true, ...(isFinal ? { fontWeight: "bold" } : {}), ...extra };
}

function count(value: number | null, isFinal: boolean): CellObject {
  return value === null ? body("—", isFinal, { align: "center" }) : { ...body("", isFinal, { align: "center" }), value, type: Number, format: "#,##0" };
}

function titleRows(title: string, subtitle: string, width: number): Row[] {
  const fill = (cell: CellObject): Row => [cell, ...Array<null>(width - 1).fill(null)];
  return [
    fill({ type: String, value: title, fontWeight: "bold", fontSize: 12, wrap: true, height: 32, columnSpan: width }),
    fill({ type: String, value: subtitle, fontStyle: "italic", fontSize: 10, columnSpan: width }),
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
    ...titleRows("Tabela 1 – Resultados das combinações de busca por base científica", subtitle, width),
    [header("Combinação"), header("Conceitos"), ...table.sources.map(header)].map((cell) => ({ ...cell, ...grid })),
    ...table.rows.map((row): Row => [
      body(row.isFinal ? `${row.code} (final)` : row.code, row.isFinal, { align: "center" }),
      body(row.names, row.isFinal, { height: Math.max(20, Math.min(400, Math.ceil(row.names.length / 38) * 17)) }),
      ...row.counts.map((value) => count(value, row.isFinal)),
    ].map((cell) => ({ ...cell, ...grid }))),
    [],
    [
      {
        value:
          "Fonte: Dados informados pelo pesquisador, organizados pelo BiblioQuant. Nota: — = não informado; 0 = nenhum resultado. As consultas podem conter publicações em comum.",
        fontStyle: "italic",
        fontSize: 10,
        wrap: true,
        columnSpan: width,
        height: 48,
      },
      ...Array<null>(width - 1).fill(null),
    ],
  ];

  const queries: SheetData = [
    ...titleRows("Quadro 1 – Consultas utilizadas em cada base", subtitle, 3),
    [header("Combinação"), header("Base"), header("Consulta")],
    ...table.rows.flatMap((row) =>
      table.sources.map((source, index): Row => [
        index === 0
          ? body(row.code, row.isFinal, { align: "center", rowSpan: table.sources.length })
          : null,
        body(source, row.isFinal),
        body(row.queries[index], row.isFinal, { fontFamily: "Times New Roman" }),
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
    fontFamily: "Times New Roman",
    fontSize: 12,
  }).toFile("biblioquant-combinacoes.xlsx");
}
