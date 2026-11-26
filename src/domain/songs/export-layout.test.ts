import { expect, it } from 'vitest';
import { parseChordPro } from '../music/chordpro-parser';
import { exportRows, paginateSongs, songPagesHtml, type ExportSong } from './export-layout';
const song: ExportSong = { title: 'Río <arriba>', artist: 'Ana & Luis', keyLabel: 'Tono G · cejilla 0', lines: parseChordPro('[G]Bajo la [D]luz de la tarde').lines };
it('keeps chord positions aligned with syllables when wrapping', () => {
  const rows = exportRows(song, 16).filter((row) => row.kind === 'lyric');
  expect(rows.length).toBeGreaterThan(1);
  const withD = rows.find((row) => row.chord.includes('D'))!;
  expect(withD.chord.indexOf('D')).toBe(withD.text.indexOf('luz'));
  expect(rows.map((row) => row.text).join(' ')).toContain('tarde');
  expect(rows.every((row) => row.text.length <= 16 && row.chord.length <= 16)).toBe(true);
});
it('paginates long content and escapes all external HTML text', () => {
  const pages = paginateSongs([{ ...song, lines: parseChordPro(Array.from({ length: 100 }, () => '[G]Última palabra').join('\n')).lines }, song], 16);
  expect(pages.length).toBeGreaterThan(2);
  const html = songPagesHtml(pages, 16);
  expect(html).toContain('Última palabra'); expect(html).toContain('Río &lt;arriba&gt;'); expect(html).toContain('Ana &amp; Luis');
  expect(html.match(/<section /g)).toHaveLength(pages.length);
  expect(() => paginateSongs([song], 1)).toThrow();
});
