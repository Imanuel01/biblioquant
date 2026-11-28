import { describe, expect, it } from 'vitest';
import { combinationsDocumentXml } from './combinations-docx';
const table = { sources: ['Scopus', 'Web of Science'], rows: [{ code: 'C1', names: 'A & B <C>', isFinal: true, counts: [0, null], queries: ['A', 'B'] }] };
describe('exportação acadêmica Word', () => {
  it('preserva zero, ausência e caracteres especiais', () => {
    const xml = combinationsDocumentXml(table);
    expect(xml).toContain('A &amp; B &lt;C&gt;');
    expect(xml).toContain('>0</w:t>');
    expect(xml).toContain('>—</w:t>');
  });
  it('gera tabela editável com cabeçalho repetível e com grade completa', () => {
    const xml = combinationsDocumentXml(table);
    expect(xml).toContain('<w:tbl>');
    expect(xml).toContain('<w:tblHeader/>');
    for (const edge of ["top", "left", "bottom", "right", "insideH", "insideV"]) {
      expect(xml).toContain(`<w:${edge} w:val="single" w:sz="4" w:color="000000"/>`);
    }
    expect(xml).not.toContain('w:val="nil"');
    expect(xml).toContain('Times New Roman');
  });
});
