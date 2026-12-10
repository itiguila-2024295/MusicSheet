import { expect, it } from 'vitest';
import { parseChordPro } from '../music/chordpro-parser';
import { exportRows, paginateSongs, songPagesHtml, exportRowHeight, PAGE_HEIGHT, SHEET, type ExportSong } from './export-layout';
const song: ExportSong = { title: 'Río <arriba>', artist: 'Ana & Luis', keyLabel: 'Tono G · cejilla 0', lines: parseChordPro('[G]Bajo la [D]luz de la tarde').lines };
it('keeps chord positions aligned with syllables when wrapping', () => {
  const rows = exportRows(song, 16).filter((row) => row.kind === 'lyric');
  expect(rows.length).toBeGreaterThan(1);
  const withD = rows.find((row) => row.chord.includes('D'))!;
  expect(withD.chord.indexOf('D')).toBe(withD.text.indexOf('luz'));
  expect(rows.map((row) => row.text).join(' ')).toContain('tarde');
  expect(rows.every((row) => row.text.length <= 16 && row.chord.length <= 16)).toBe(true);
});
it('prints nested repetition brackets and counts without changing the parsed song', () => {
  const parsed = parseChordPro('{start_of_repeat: 2}\n[G]Primera luz\n{start_of_repeat: 3}\n[D]Segunda luz\n{end_of_repeat}\n[G]Última luz\n{end_of_repeat}');
  const snapshot = JSON.stringify(parsed);
  const rows = exportRows({ ...song, lines: parsed.lines }, 32);
  const lyrics = rows.filter((row) => row.kind === 'lyric');
  expect(lyrics.map((row) => row.text)).toEqual(['[ Primera luz', '  [ Segunda luz ] ×3', '  Última luz ] ×2']);
  expect(lyrics[0]!.chord.indexOf('G')).toBe(lyrics[0]!.text.indexOf('Primera'));
  expect(lyrics[1]!.chord.indexOf('D')).toBe(lyrics[1]!.text.indexOf('Segunda'));
  expect(rows.some((row) => /Repetir|Fin de repetición|│/.test(row.text))).toBe(false);
  expect(JSON.stringify(parsed)).toBe(snapshot);
});
it('reserves space for repetition endings while wrapping aligned chords', () => {
  const rows = exportRows({ ...song, lines: parseChordPro('{start_of_repeat: 12}\n[G]Bajo la [D]luz de la tarde se escucha la canción\n{end_of_repeat}').lines }, 20).filter((row) => row.kind === 'lyric');
  expect(rows.every((row) => row.text.length <= 20 && row.chord.length <= 20)).toBe(true);
  expect(rows.at(-1)!.text.endsWith('] ×12')).toBe(true);
  const d = rows.find((row) => row.chord.includes('D'))!;
  expect(d.chord.indexOf('D')).toBe(d.text.indexOf('luz'));
});
it('keeps a short repeated block together and marks oversized continuations', () => {
  const short = parseChordPro(`${'[G]Preparación\n'.repeat(11)}{comment: Coro}\n{start_of_repeat: 2}\n${'[C]Canción repetida\n'.repeat(4)}{end_of_repeat}`).lines;
  const pages = paginateSongs([{ ...song, lines: short }], 16);
  expect(pages.filter((page) => page.rows.some((row) => row.repeatGroups?.length))).toHaveLength(1);
  const long = parseChordPro(`{start_of_repeat: 4}\n${Array.from({ length: 30 }, (_, i) => `[G]Línea ${i}`).join('\n')}\n{end_of_repeat}`).lines;
  const continued = paginateSongs([{ ...song, lines: long }], 16);
  expect(continued.some((page) => page.repeatContinuesAfter)).toBe(true);
  expect(continued.some((page) => page.repeatContinuesBefore)).toBe(true);
  expect(continued.flatMap((page) => page.rows).filter((row) => row.text.endsWith('] ×4'))).toHaveLength(1);
  for (const page of [...pages, ...continued]) expect(page.rows.reduce((sum, row) => sum + exportRowHeight(row, 16), 0)).toBeLessThanOrEqual(PAGE_HEIGHT - SHEET.contentTop - SHEET.contentBottom + 0.001);
});
it('preserves named comments and prints empty repeats without technical labels', () => {
  const rows = exportRows({ ...song, lines: parseChordPro('{comment: Repetir ×2}\n{start_of_repeat: 3}\n{end_of_repeat}').lines }, 40);
  expect(rows.some((row) => row.kind === 'section' && row.text === 'Repetir ×2')).toBe(true);
  expect(rows.some((row) => row.text === '[ ] ×3')).toBe(true);
});
it('paginates long content and escapes all external HTML text', () => {
  const pages = paginateSongs([{ ...song, lines: parseChordPro(Array.from({ length: 100 }, () => '[G]Última palabra').join('\n')).lines }, song], 16);
  expect(pages.length).toBeGreaterThan(2);
  const html = songPagesHtml(pages, 16);
  expect(html).toContain('Última palabra'); expect(html).toContain('Río &lt;arriba&gt;'); expect(html).toContain('Ana &amp; Luis');
  expect(html.match(/<section /g)).toHaveLength(pages.length);
  expect(() => paginateSongs([song], 1)).toThrow();
});
