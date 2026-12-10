import { expect, it } from 'vitest';
import { chordLabel, parseAnnotatedChord, serializeAnnotatedChord } from './chord-annotations';
import { extractLyrics, parseChordPro } from './chordpro-parser';
import { transposeLines } from './transpose';
import { appendInstrumentalChord, moveChordTo, reorderInstrumentalChord, wrapRepeat } from '../editor/chordpro-editing';
import { exportRows } from '../songs/export-layout';

it('separates duration, strikes, alternative harmony and directions without changing lyrics', () => {
  const source = '[G|beats=8|hits=4|note=corte|alt=G7]Luz';
  const parsed = parseChordPro(source);
  expect(parsed.issues).toEqual([]);
  expect(parsed.lines[0]?.segments[0]).toEqual({ chord: 'G', beats: 8, hits: 4, annotation: 'corte', alternative: 'G7', lyric: 'Luz' });
  expect(extractLyrics(source)).toBe('Luz');
  const segment = parsed.lines[0]!.segments[0]!;
  expect(chordLabel(segment)).toBe('Gxxxx (o G7) · corte');
  expect(chordLabel(segment, true)).toContain('8 t');
});
it('transposes both chords while retaining all execution metadata and the source', () => {
  const source = '[G|beats=8|hits=4|note=corte|alt=G7]Luz';
  const parsed = parseChordPro(source).lines;
  const output = transposeLines(parsed, { originalKey: { tonic: 'G', mode: 'major' }, soundingKey: { tonic: 'F', mode: 'major' }, capoOffset: 0, notation: 'american' });
  expect(output[0]?.segments[0]).toMatchObject({ chord: 'F', alternative: 'F7', beats: 8, hits: 4, annotation: 'corte', lyric: 'Luz' });
  expect(parsed[0]?.segments[0]?.chord).toBe('G');
});
it('validates annotation limits and rejects malformed or injected markup', () => {
  for (const source of ['G|beats=0', 'G|hits=65', 'G|beats=2|beats=4', 'G|note={bad}', 'G|alt=H', 'G|oops=4']) expect(parseAnnotatedChord(source)).toBeNull();
  expect(serializeAnnotatedChord({ chord: 'D', hits: 4 })).toBe('D|hits=4');
  expect(() => serializeAnnotatedChord({ chord: 'G', annotation: 'corte|beats=8' })).toThrow();
});
it('keeps printed commas and dashes beside transposable chords without adding direction dividers', () => {
  const source = 'Y tú [G]gozo en mi corazó[D]n      [D|note=,]  [A|note=,]  [Bb|note=–]   [B7]';
  const parsed = parseChordPro(source);
  expect(parsed.issues).toEqual([]);
  const labels = (lines: typeof parsed.lines) => lines.flatMap((line) => line.segments.filter((segment) => segment.chord).map((segment) => chordLabel(segment)));
  expect(labels(parsed.lines)).toEqual(['G', 'D', 'D,', 'A,', 'Bb –', 'B7']);
  const changed = transposeLines(parsed.lines, { originalKey: { tonic: 'G', mode: 'major' }, soundingKey: { tonic: 'A', mode: 'major' }, capoOffset: 0, notation: 'american' });
  expect(labels(changed)).toEqual(['A', 'E', 'E,', 'B,', 'C –', 'C#7']);
  expect(changed[0]!.segments.map((segment) => segment.lyric).join('')).toBe(extractLyrics(source));
  expect(labels(parsed.lines)).toEqual(['G', 'D', 'D,', 'A,', 'Bb –', 'B7']);
  const rows = exportRows({ title: 'Prueba', artist: '', keyLabel: 'G', lines: parsed.lines }, 80).filter((row) => row.kind === 'lyric');
  expect(rows[0]!.chord).toMatch(/D,\s+A,\s+Bb –\s+B7/);
  expect(rows[0]!.chord).not.toContain('·');
  expect(rows[0]!.text.trimEnd()).toBe('Y tú gozo en mi corazón');
});
it('formats punctuation without changing written directions, duration or strike notation', () => {
  for (const [annotation, label] of [[',', 'D,'], [';', 'D;'], [':', 'D:'], ['...', 'D...'], ['—', 'D —'], ['-', 'D -'], [' – ', 'D –']] as const) {
    expect(chordLabel({ chord: 'D', lyric: '', annotation })).toBe(label);
  }
  expect(chordLabel({ chord: 'D', lyric: '', annotation: 'corte - dejar sonar', beats: 4, hits: 2 }, true)).toBe('Dxx · 4 t · corte - dejar sonar');
});
it('preserves instrumental runs and repeat bounds through transposition and exports', () => {
  const source = wrapRepeat('[G] [D]\n[G]Luz\n[D|hits=4]', 0, 2, 2);
  const parsed = parseChordPro(source);
  expect(parsed.issues).toEqual([]); expect(parsed.lines[2]?.repeatDepth).toBe(1);
  const rows = exportRows({ title: 'Ensayo', artist: '', keyLabel: 'G', lines: parsed.lines }, 50);
  expect(parsed.lines.some((line) => line.type === 'section' && line.sectionTitle === 'Repetir ×2')).toBe(true);
  expect(rows.some((row) => row.text.endsWith('] ×2'))).toBe(true);
  expect(rows.some((row) => row.chord.includes('xxxx'))).toBe(true);
  expect(rows.some((row) => row.text.startsWith('['))).toBe(true);
  expect(rows.some((row) => /G\s+D/.test(row.chord))).toBe(true);
  expect(parseChordPro('{end_of_repeat}').issues).not.toHaveLength(0);
  expect(parseChordPro('{start_of_repeat: 2}\n[G]Luz').issues).not.toHaveLength(0);
});
it('edits instrumental runs and moves one annotated chord without dropping neighbors', () => {
  expect(appendInstrumentalChord('[G]', 0, 'D|hits=4')).toBe('[G] [D|hits=4]');
  expect(appendInstrumentalChord('Luz', 0, 'G')).toBe('[G]\nLuz');
  const source = '[G|hits=4]Luz de casa';
  const changed = moveChordTo(source, 0, 10, source.indexOf('casa'));
  expect(changed).toBe('Luz de [G|hits=4]casa');
  expect(extractLyrics(changed)).toBe(extractLyrics(source));
  expect(reorderInstrumentalChord('[G|beats=8]  [D|hits=4]', 0, 0, 1)).toBe('[D|hits=4]  [G|beats=8]');
  expect(() => reorderInstrumentalChord('[G]Luz [D]Casa', 0, 0, 1)).toThrow();
});
it('keeps long execution directions inside export columns without losing content', () => {
  const note = 'dejar sonar suavemente hasta el siguiente cambio de sección';
  const lines = parseChordPro(`[G|note=${note}]Luz`).lines;
  const rows = exportRows({ title: 'Prueba', artist: '', keyLabel: 'G', lines }, 24);
  expect(rows.every((row) => row.text.length <= 24 && row.chord.length <= 24)).toBe(true);
  expect(rows.map((row) => row.chord).join(' ')).toContain('dejar sonar');
  expect(rows.map((row) => row.text).join(' ')).toContain('Luz');
});
