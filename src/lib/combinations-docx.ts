import type { CombinationTable } from "./bibliometrics";

const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
function escapeXml(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
function paragraph(value: string, bold = false, center = false, small = false, keep = false) {
  return `<w:p><w:pPr>${keep ? '<w:keepNext/>' : ''}<w:spacing w:after="60" w:line="240" w:lineRule="auto"/><w:jc w:val="${center ? 'center' : 'left'}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>${bold ? '<w:b/>' : ''}<w:sz w:val="${small ? 20 : 24}"/><w:szCs w:val="${small ? 20 : 24}"/></w:rPr><w:t xml:space="preserve">${escapeXml(value)}</w:t></w:r></w:p>`;
}
const rule = '<w:bottom w:val="single" w:sz="4" w:color="000000"/>';
function row(values: string[], widths: number[], header = false, final = false) {
  return `<w:tr><w:trPr><w:cantSplit/>${header ? '<w:tblHeader/>' : ''}</w:trPr>${values.map((v, i) => `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/>${header ? `<w:tcBorders>${rule}</w:tcBorders>` : ''}<w:vAlign w:val="center"/></w:tcPr>${paragraph(v, header || final, i !== 1)}</w:tc>`).join('')}</w:tr>`;
}
export function combinationsDocumentXml(table: CombinationTable) {
  const total = 9070;
  // Com as quatro bases (incluindo o PubMed) as colunas encolhem para sobrar espaço aos conceitos.
  const compact = table.sources.length > 3;
  const sourceWidths = table.sources.map(source => source === "ScienceDirect" ? (compact ? 1500 : 1900) : source === "Scopus" ? (compact ? 1100 : 1200) : (compact ? 1150 : 1450));
  const widths = [1650, total - 1650 - sourceWidths.reduce((sum, width) => sum + width, 0), ...sourceWidths];
  return `${xml}<w:document xmlns:w="${ns}"><w:body>${paragraph('Tabela 1 – Resultados das combinações de busca por base científica', true, false, false, true)}<w:tbl><w:tblPr><w:tblW w:w="${total}" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="000000"/><w:left w:val="single" w:sz="4" w:color="000000"/>${rule}<w:right w:val="single" w:sz="4" w:color="000000"/><w:insideH w:val="single" w:sz="4" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:color="000000"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="80" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${row(['Combinação','Conceitos',...table.sources], widths, true)}${table.rows.map(r => row([r.isFinal ? `${r.code} (final)` : r.code, r.names, ...r.counts.map(n => n === null ? '—' : n.toLocaleString('pt-BR'))], widths, false, r.isFinal)).join('')}</w:tbl>${paragraph('Fonte: Dados informados pelo pesquisador, organizados pelo BiblioQuant.', false, false, true)}${paragraph('Nota: — = não informado; 0 = nenhum resultado. As consultas podem conter publicações em comum.', false, false, true)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1701" w:right="1134" w:bottom="1134" w:left="1701" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
}
export async function downloadCombinationsDocx(table: CombinationTable) {
  const { zipSync, strToU8 } = await import('fflate');
  const bytes = zipSync({
    '[Content_Types].xml': strToU8(`${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`),
    '_rels/.rels': strToU8(`${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`),
    'word/document.xml': strToU8(combinationsDocumentXml(table)),
  });
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'biblioquant-tabela-academica.docx';
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
