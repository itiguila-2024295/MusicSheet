import { describe, expect, it } from 'vitest';
import { getShapeKey, validateCapo } from '../capo';
import { parseChord } from '../chord-parser';
import { extractLyrics, parseChordPro } from '../chordpro-parser';
import { noteIndex, pitchClass, prefersFlats, spellNote } from '../key-spelling';
import { formatKey } from '../notation';
import { transposeLines } from '../transpose';
import type { MusicalKey, TranspositionContext } from '../types';

const originalKey: MusicalKey = { tonic: 'G', mode: 'major' };
const context: TranspositionContext = {
  originalKey, soundingKey: { tonic: 'F', mode: 'major' }, capoOffset: 2, notation: 'latin',
};

describe('ChordPro parsing', () => {
  it('preserves syllables, repeated spaces, leading text, empty chords and blank lines', () => {
    const result = parseChordPro('Antes  [G]ca[D]sa [Em][C]\n\nSin acordes');
    expect(result.issues).toEqual([]);
    expect(result.lines[0]).toEqual({ type: 'lyric', segments: [
      { chord: null, lyric: 'Antes  ' }, { chord: 'G', lyric: 'ca' },
      { chord: 'D', lyric: 'sa ' }, { chord: 'Em', lyric: '' }, { chord: 'C', lyric: '' },
    ] });
    expect(result.lines[1]).toEqual({ type: 'lyric', segments: [{ chord: null, lyric: '' }] });
  });
  it('normalizes line endings and recognizes sections and metadata', () => {
    const result = parseChordPro('{title: Camino}\r\n{comment: Estrofa}\r[G]Luz\n{soc}\n[C]Casa\n{eoc}');
    expect(result.lines).toHaveLength(4);
    expect(result.lines[0]).toEqual({ type: 'section', sectionTitle: 'Estrofa', segments: [] });
    expect(result.lines[2]).toEqual({ type: 'section', sectionTitle: 'Coro', segments: [] });
    expect(extractLyrics('{comment: Coro}\n[G]Río [D]arriba')).toBe('Río arriba');
  });
  it('keeps malformed chords and unknown directives visible with diagnostics', () => {
    const result = parseChordPro('[H]texto [G]bien\n[G\n{unknown: text}');
    expect(result.issues).toHaveLength(3);
    expect(extractLyrics('[H]texto [G]bien')).toBe('[H]texto bien');
    expect(parseChord('Garbage')).toBeNull();
  });
});

describe('transposition and notation', () => {
  it('matches the approved G → F, capo 2, Latin example without mutating the source', () => {
    const parsed = parseChordPro('[G]Bajo la luz de la [D]tarde');
    expect(transposeLines(parsed.lines, context)).toEqual([{ type: 'lyric', segments: [
      { chord: 'Mib', lyric: 'Bajo la luz de la ' }, { chord: 'Sib', lyric: 'tarde' },
    ] }]);
    expect(parsed.lines[0]?.segments[0]?.chord).toBe('G');
  });
  it('transposes slash bass independently and preserves extensions', () => {
    const lines = parseChordPro('[Gmaj7/B]Luz [D7/F#]de [Cadd9]casa [Em7]hoy').lines;
    const output = transposeLines(lines, { ...context, notation: 'american' });
    expect(output[0]?.segments.map((segment) => segment.chord)).toEqual(['Ebmaj7/G', 'Bb7/D', 'Abadd9', 'Cm7']);
  });
  it('uses shape-key spelling, retains minor mode and converts Latin accidentals', () => {
    expect(getShapeKey({ tonic: 'F', mode: 'minor' }, 2)).toEqual({ tonic: 'Eb', mode: 'minor' });
    expect(formatKey({ tonic: 'Bb', mode: 'minor' }, 'latin')).toBe('Sibm');
    expect(formatKey({ tonic: 'F#', mode: 'major' }, 'latin')).toBe('Fa#');
    expect(noteIndex('Cb')).toBe(11);
    expect(noteIndex('B#')).toBe(0);
  });
  it('preserves pitch classes through every original/target/capo combination', () => {
    for (let original = 0; original < 12; original++) {
      for (let target = 0; target < 12; target++) {
        for (let capo = 0; capo < 12; capo++) {
          const output = transposeLines(parseChordPro('[C#7/G#]Luz').lines, {
            originalKey: { tonic: spellNote(original, false), mode: 'major' },
            soundingKey: { tonic: spellNote(target, prefersFlats(target)), mode: 'major' },
            capoOffset: validateCapo(capo), notation: 'american',
          });
          const chord = parseChord(output[0]?.segments[0]?.chord ?? '');
          expect(chord).not.toBeNull();
          expect(noteIndex(chord!.root)).toBe(pitchClass(1 + target - capo - original));
          expect(noteIndex(chord!.bass!)).toBe(pitchClass(8 + target - capo - original));
        }
      }
    }
  });
  it('enforces capo and integer boundaries', () => {
    expect(validateCapo(0)).toBe(0);
    expect(validateCapo(11)).toBe(11);
    for (const value of [-1, 12, 1.5, NaN, Infinity]) expect(() => validateCapo(value)).toThrow();
    expect(() => pitchClass(1.5)).toThrow();
    expect(() => noteIndex('H')).toThrow();
  });
});
