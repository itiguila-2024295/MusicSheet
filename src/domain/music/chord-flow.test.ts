import { expect, it } from 'vitest';
import { parseChordPro } from './chordpro-parser';
import { chordFlowGroups, layoutChordFlow } from './chord-flow';
import { exportRows } from '../songs/export-layout';

const flow = (source: string, width = 80) => layoutChordFlow(chordFlowGroups(parseChordPro(source).lines[0]!.segments), (text) => text.length, width, 1);
it('places trailing instrumental chords horizontally in source order', () => {
  const rows = flow('[G]Aquí estoy [C] [D]');
  const chords = rows.flatMap((row) => row.cells.filter((cell) => cell.label));
  expect(rows).toHaveLength(1);
  expect(chords.map((cell) => cell.label)).toEqual(['G', 'C', 'D']);
  expect(chords[2]!.x).toBeGreaterThan(chords[1]!.x + chords[1]!.labelWidth);
  expect(chords[1]!.x).toBeGreaterThanOrEqual('Aquí estoy '.length);
});
it('retains empty-lyric chord sequences and continues them on the next row when needed', () => {
  const rows = flow('Para [C]ti[Em][D]', 8);
  expect(rows.flatMap((row) => row.cells.filter((cell) => cell.label).map((cell) => cell.label))).toEqual(['C', 'Em', 'D']);
  const instrumental = rows.find((row) => row.cells.some((cell) => cell.label === 'Em'))!;
  expect(instrumental.cells.filter((cell) => cell.label).map((cell) => cell.label)).toEqual(['Em', 'D']);
});
it('expands only colliding anchors and leaves natural words unchanged otherwise', () => {
  const ordinary = flow('[D|hits=3]Me dio [G]belleza');
  expect(ordinary[0]!.cells.find((cell) => cell.label === 'G')?.x).toBe('Me dio '.length);
  const dense = flow('[Cmaj7]a[D]mor');
  expect(dense[0]!.cells.find((cell) => cell.label === 'D')?.x).toBe(6);
  expect(dense[0]!.cells.map((cell) => cell.lyric).join('')).toBe('amor');
});
it('wraps entire anchored words and preserves their internal chord association', () => {
  const rows = flow('una l[C]ugar', 6);
  expect(rows).toHaveLength(2);
  expect(rows[1]!.cells.map((cell) => cell.lyric).join('')).toBe('lugar');
  expect(rows[1]!.cells.find((cell) => cell.label === 'C')?.x).toBe(1);
});
it('exports adjacent trailing chords on a single chord row without modifying source', () => {
  const source = 'Para [C]ti[Em][D]';
  const rows = exportRows({ title: 'Prueba', artist: '', keyLabel: 'G', lines: parseChordPro(source).lines }, 40).filter((row) => row.kind === 'lyric');
  expect(rows[0]!.chordRows).toHaveLength(1);
  expect(rows[0]!.chord).toMatch(/C\s+Em\s+D/);
  expect(source).toBe('Para [C]ti[Em][D]');
});
it('does not position repeated boundary spaces beyond the available row width', () => {
  const rows = layoutChordFlow([{ parts: [{ label: '', lyric: 'fin' }], whitespace: false },
    { parts: [{ label: '', lyric: '   ' }], whitespace: true },
    { parts: [{ label: '', lyric: '   ' }], whitespace: true }], (text) => text.length, 4, 1);
  expect(rows.flatMap((row) => row.cells).every((cell) => cell.x <= 4)).toBe(true);
});
