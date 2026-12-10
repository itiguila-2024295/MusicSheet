import { expect, it } from 'vitest';
import { parseChordPro } from './chordpro-parser';
import { lyricContent, wrapLyrics } from './lyric-layout';
import { exportRows, paginateSongs, rowChordLines } from '../songs/export-layout';
import { chordLabel } from './chord-annotations';

it('joins syllables into the original phrase without adding spaces at chord boundaries', () => {
  const line = parseChordPro('[D]El manto de alegría en l[C]ugar de p[D]esad[G]ez').lines[0]!;
  const content = lyricContent(line.segments);
  expect(content.text).toBe('El manto de alegría en lugar de pesadez');
  expect(content.anchors.find((anchor) => anchor.label === 'C')?.offset).toBe(content.text.indexOf('ugar'));
  const rows = exportRows({ title: 'Prueba', artist: '', keyLabel: 'G', lines: [line] }, 80).filter((row) => row.kind === 'lyric');
  expect(rows[0]?.text).toBe(content.text);
  expect(rows[0]?.chord.indexOf('C')).toBe(content.text.indexOf('ugar'));
});
it('keeps Me dio contiguous and prints execution marks directly after the chord', () => {
  const lines = parseChordPro('[D|beats=4|hits=3]Me dio [G]belleza en vez de ceniza').lines;
  const rows = exportRows({ title: 'Prueba', artist: '', keyLabel: 'G', lines }, 60).filter((row) => row.kind === 'lyric');
  expect(rows[0]?.text).toBe('Me dio belleza en vez de ceniza');
  expect(rows[0]?.chord).toContain('Dxxx'); expect(rows[0]?.chord).not.toContain('· xxx');
  expect(chordLabel({ chord: 'D', lyric: '', hits: 3 })).toBe('Dxxx');
});
it('retains long directions and lyric text in horizontal flow and page budgets', () => {
  const song = { title: 'Prueba', artist: '', keyLabel: 'G', lines: parseChordPro('[G|note=dejar sonar suavemente]Me [D]dio [Em]luz').lines };
  const rows = exportRows(song, 16).filter((row) => row.kind === 'lyric');
  expect(rows.map((row) => row.text).join('').replace(/\s/g, '')).toBe('Medioluz');
  expect(rows.flatMap(rowChordLines).join(' ')).toContain('dejar sonar');
  expect(rows.flatMap(rowChordLines).every((line) => line.length <= 16)).toBe(true);
  expect(rows.some((row) => rowChordLines(row).length > 1)).toBe(true);
  expect(paginateSongs([song], 12)).toHaveLength(1);
});
it('wraps whole lyric words independently of chords, retaining combined characters', () => {
  const text = 'Me dio belleza en lugar de ceniza';
  const rows = wrapLyrics(text, 16);
  expect(rows.map((row) => row.text).join('')).toBe(text);
  expect(rows.some((row) => row.text.includes('lugar'))).toBe(true);
  expect(wrapLyrics('a\u0301', 1)[0]?.text).toBe('a\u0301');
});
