import { expect, it } from 'vitest';
import { convertScanLayout } from '../src/data/scanner/scan-layout';
import { parseChordPro } from '../src/domain/music/chordpro-parser';

const base = { title: 'Prueba', artist: '', originalKey: { tonic: 'G', mode: 'major' }, warnings: [] };
it('anchors repeated syllables deterministically and preserves trailing instrumental chords', () => {
  const result = convertScanLayout({ ...base, lines: [{ kind: 'lyric', text: 'Luz y Luz', chords: [
    { symbol: 'G', anchor: 'Luz', occurrence: 0 }, { symbol: 'D', anchor: 'Luz', occurrence: 1 },
    { symbol: 'C', anchor: '', occurrence: 0, hits: 4 },
  ] }] });
  expect(result.chordPro).toBe('[G]Luz y [D]Luz[C|hits=4]');
});
it('keeps instrumental durations distinct from chord suffixes and repeat counts', () => {
  const result = convertScanLayout({ ...base, lines: [
    { kind: 'section', text: 'Intro', chords: [] },
    { kind: 'instrumental', text: '', chords: [{ symbol: 'G7', beats: 8, anchor: '', occurrence: 0 }] },
    { kind: 'repeat_start', text: '', chords: [], repeatCount: 2 },
    { kind: 'lyric', text: 'Libre', chords: [{ symbol: 'D', beats: 4, hits: 4, anchor: 'Libre', occurrence: 0 }] },
    { kind: 'repeat_end', text: '', chords: [] },
  ] });
  expect(result.chordPro).toContain('[G7|beats=8]'); expect(result.chordPro).toContain('[D|beats=4|hits=4]Libre');
  expect(parseChordPro(result.chordPro).issues).toEqual([]);
});
it('isolates missing anchors and invalid chords without losing the visible lyrics', () => {
  const line = { kind: 'lyric', text: 'Luz', chords: [{ symbol: 'G', anchor: 'Casa', occurrence: 0 }] };
  const missing = convertScanLayout({ ...base, lines: [line] });
  expect(missing.chordPro).toBe('Luz\n{comment: Acordes con ubicación por revisar}\n[G]');
  expect(missing.warnings).not.toHaveLength(0);
  const invalid = convertScanLayout({ ...base, lines: [{ ...line, chords: [{ symbol: 'H', anchor: 'Luz', occurrence: 0 }] }] });
  expect(invalid.chordPro).toContain('Luz'); expect(invalid.chordPro).toContain('Acorde por revisar: H');
  const end = convertScanLayout({ ...base, lines: [{ kind: 'repeat_end', text: '', chords: [] }] });
  expect(parseChordPro(end.chordPro).issues).toEqual([]); expect(end.warnings).not.toHaveLength(0);
});
it('surfaces ambiguous image regions and escapes literal markup without executing it', () => {
  const line = { kind: 'lyric', text: 'Luz', chords: [] };
  expect(convertScanLayout({ ...base, warnings: ['Revisar acorde sobre Luz'], lines: [line] }).warnings).toEqual(['Revisar acorde sobre Luz']);
  const injected = convertScanLayout({ ...base, lines: [{ ...line, text: '{end_of_repeat}' }] });
  expect(injected.chordPro).toBe('｛end_of_repeat｝');
  expect(parseChordPro(injected.chordPro).issues).toEqual([]);
});

it('recovers printed repeat brackets and attached duration/strike symbols as seen on music sheets', () => {
  const result = convertScanLayout({ ...base, lines: [
    { kind: 'lyric', text: '[ Luz sobre el camino', chords: [{ symbol: '4Dxxx', anchor: 'Luz', occurrence: 0, alternative: '', note: null }] },
    { kind: 'lyric', text: 'Cantamos juntos ]x2', chords: [{ symbol: '8G', anchor: 'juntos', occurrence: 0 }] },
  ] });
  expect(result.chordPro).toContain('［ [D|beats=4|hits=3]Luz');
  expect(result.chordPro).toContain('[G|beats=8]juntos ］x2');
  expect(parseChordPro(result.chordPro).issues).toEqual([]); expect(result.warnings.length).toBeGreaterThan(0);
});
it('does not guess among repeated words when the occurrence is missing', () => {
  const result = convertScanLayout({ ...base, lines: [{ kind: 'lyric', text: 'Luz y Luz', chords: [{ symbol: 'D', anchor: 'Luz' }] }] });
  expect(result.chordPro.startsWith('Luz y Luz\n')).toBe(true); expect(result.chordPro.endsWith('[D]')).toBe(true);
});
it('normalizes unambiguous whitespace, case and decomposed Unicode without changing original lyrics', () => {
  const text = 'Cancio\u0301n   de luz';
  const result = convertScanLayout({ ...base, lines: [{ kind: 'lyric', text, chords: [{ symbol: 'G', anchor: 'CANCIÓN DE', occurrence: 0 }] }] });
  expect(result.chordPro).toBe(`[G]${text}`); expect(result.warnings).not.toHaveLength(0);
});
it('keeps incomplete repeats editable without inventing a closing boundary', () => {
  const result = convertScanLayout({ ...base, lines: [{ kind: 'repeat_start', text: '', chords: [], repeatCount: 2 }, { kind: 'lyric', text: 'Luz', chords: [] }] });
  expect(result.chordPro).toContain('límite final por revisar'); expect(result.chordPro).not.toContain('{end_of_repeat}');
  expect(parseChordPro(result.chordPro).issues).toEqual([]);
});
it('does not pair the end of an invalid inner repeat with its valid outer repeat', () => {
  const result = convertScanLayout({ ...base, lines: [
    { kind: 'repeat_start', text: '', repeatCount: 2 }, { kind: 'repeat_start', text: '', repeatCount: 0 },
    { kind: 'lyric', text: 'Luz' }, { kind: 'repeat_end', text: '' }, { kind: 'lyric', text: 'Casa' }, { kind: 'repeat_end', text: '' },
  ] });
  expect(result.chordPro).toContain('{start_of_repeat: 2}'); expect(result.chordPro.endsWith('{end_of_repeat}')).toBe(true);
  expect(parseChordPro(result.chordPro).issues).toEqual([]);
});
it('retains the valid chord when optional metadata is invalid and rejects broken envelopes', () => {
  const result = convertScanLayout({ ...base, lines: [{ kind: 'lyric', text: 'Luz', chords: [{ symbol: 'G', anchor: 'Luz', occurrence: 0, beats: 0, hits: null, alternative: '', note: 'corte|rápido' }] }] });
  expect(result.chordPro).toBe('[G|note=corte｜rápido]Luz'); expect(result.warnings).not.toHaveLength(0);
  expect(() => convertScanLayout({ ...base, lines: 'not an array' })).toThrow();
});
