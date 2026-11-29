import { expect, it } from 'vitest';
import { parseChordPro } from './chordpro-parser';
import { lyricContent, mapNativeRows, anchorRow, stackChordLabels, wrapLyrics } from './lyric-layout';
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
it('stacks colliding chord labels without moving their lyric anchors', () => {
  const result = stackChordLabels([{ label: 'Dxxx', x: 0, width: 30, height: 18 }, { label: 'G', x: 20, width: 12, height: 18 }], 200, 4);
  expect(result.labels.map((label) => label.x)).toEqual([0, 20]);
  expect(result.labels[0]?.lane).not.toBe(result.labels[1]?.lane); expect(result.height).toBe(36);
});
it('retains long directions and natural lyric text in export lanes and page budgets', () => {
  const song = { title: 'Prueba', artist: '', keyLabel: 'G', lines: parseChordPro('[G|note=dejar sonar suavemente]Me [D]dio [Em]luz').lines };
  const rows = exportRows(song, 16).filter((row) => row.kind === 'lyric');
  expect(rows.map((row) => row.text).join('')).toBe('Me dio luz');
  expect(rows.flatMap(rowChordLines).join(' ')).toContain('dejar sonar');
  expect(rows.flatMap(rowChordLines).every((line) => line.length <= 16)).toBe(true);
  expect(rows.some((row) => rowChordLines(row).length > 1)).toBe(true);
  expect(paginateSongs([song], 12)).toHaveLength(1);
});
it('maps wrapped native text to original source offsets including trimmed boundary spaces', () => {
  const text = 'Me dio belleza en vez de ceniza';
  const rows = mapNativeRows(text, ['Me dio belleza', 'en vez de ceniza']);
  expect(rows[1]?.start).toBe(15);
  expect(anchorRow(rows, text.indexOf('vez'))).toBe(1);
  expect(() => mapNativeRows(text, ['Me dio otra letra'])).toThrow();
});
it('wraps whole lyric words independently of chords, retaining combined characters', () => {
  const text = 'Me dio belleza en lugar de ceniza';
  const rows = wrapLyrics(text, 16);
  expect(rows.map((row) => row.text).join('')).toBe(text);
  expect(rows.some((row) => row.text.includes('lugar'))).toBe(true);
  expect(wrapLyrics('a\u0301', 1)[0]?.text).toBe('a\u0301');
});
