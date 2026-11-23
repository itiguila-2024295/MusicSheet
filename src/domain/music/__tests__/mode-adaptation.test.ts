import { describe, expect, it } from 'vitest';
import { parseChordPro } from '../chordpro-parser';
import { transposeSong } from '../transpose';
import type { MusicalKey, TranspositionContext } from '../types';
import { noteIndex, pitchClass, spellNote } from '../key-spelling';
import { validateCapo } from '../capo';
import { parseChord } from '../chord-parser';

const major: MusicalKey = { tonic: 'C', mode: 'major' };
const minor: MusicalKey = { tonic: 'C', mode: 'minor' };

function render(source: string, originalKey = major, soundingKey = minor, capoOffset = 0) {
  const display = transposeSong(parseChordPro(source).lines, {
    originalKey, soundingKey, capoOffset: validateCapo(capoOffset), notation: 'american',
  });
  return { ...display, chords: display.lines.flatMap((line) => line.segments.map((segment) => segment.chord)) };
}

describe('temporary parallel-mode adaptation', () => {
  it('maps all seven major triads to the corresponding natural-minor degrees', () => {
    expect(render('[C]a [Dm]b [Em]c [F]d [G]e [Am]f [Bdim]g').chords)
      .toEqual(['Cm', 'Ddim', 'Eb', 'Fm', 'Gm', 'Ab', 'Bb']);
  });
  it('maps natural minor back to major by degree', () => {
    expect(render('[Cm]a [Ddim]b [Eb]c [Fm]d [Gm]e [Ab]f [Bb]g', minor, major).chords)
      .toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim']);
  });
  it('adapts seventh qualities and slash bass including the lowered third and seventh', () => {
    expect(render('[Cmaj7/E]a [Dm7/F]b [Em7]c [Fmaj7]d [G7/B]e [Am7]f [Bm7b5]g').chords)
      .toEqual(['Cm7/Eb', 'Dm7b5/F', 'Ebmaj7', 'Fm7', 'Gm7/Bb', 'Abmaj7', 'Bb7']);
  });
  it('combines adaptation with transposition and capo without applying offsets twice', () => {
    const result = render('[G/B]a [D7/F#]b [Em]c [C]d', { tonic: 'G', mode: 'major' }, { tonic: 'F', mode: 'minor' }, 2);
    expect(result.chords).toEqual(['Ebm/Gb', 'Bbm7/Db', 'Cb', 'Abm']);
    expect(result.preservedChords).toEqual([]);
  });
  it('keeps chromatic chords, extended chords and chromatic bass intact except for ordinary transposition', () => {
    const result = render('[C]a [D7]b [F#dim]c [Cadd9]d [C/F#]e [Gsus4]f', major, { tonic: 'D', mode: 'minor' });
    expect(result.chords).toEqual(['Dm', 'E7', 'G#dim', 'Dadd9', 'D/G#', 'Asus4']);
    expect(result.preservedChords).toEqual(['D7', 'F#dim', 'Cadd9', 'C/F#', 'Gsus4']);
  });
  it('preserves a harmonic-minor dominant rather than pretending it belongs to natural minor', () => {
    const result = render('[Am]a [E7/G#]b', { tonic: 'A', mode: 'minor' }, { tonic: 'A', mode: 'major' });
    expect(result.chords).toEqual(['A', 'E7/G#']);
    expect(result.preservedChords).toEqual(['E7/G#']);
  });
  it('restores original spelling, suffixes, lyrics and sections after repeated mode selections', () => {
    const source = '{comment: Coro}\n[C/E]Luz  [Dm7]de [Em]la [Gsus4]casa\n';
    const parsed = parseChordPro(source);
    const baseline = structuredClone(parsed.lines);
    parsed.lines.forEach((line) => { line.segments.forEach(Object.freeze); Object.freeze(line); });
    Object.freeze(parsed.lines);
    for (let iteration = 0; iteration < 50; iteration++) {
      transposeSong(parsed.lines, { originalKey: major, soundingKey: minor, capoOffset: 0, notation: 'latin' });
      const restored = transposeSong(parsed.lines, { originalKey: major, soundingKey: major, capoOffset: 0, notation: 'american' });
      expect(restored.lines).toEqual(baseline);
      expect(restored.preservedChords).toEqual([]);
    }
    expect(parsed.lines).toEqual(baseline);
  });
  it('does not respell source accidentals when restoring the original pitch and mode', () => {
    const key: MusicalKey = { tonic: 'Gb', mode: 'major' };
    const source = '[Gb/Bb]a [Cb]b [Db7]c';
    expect(render(source, key, key).chords).toEqual(['Gb/Bb', 'Cb', 'Db7']);
  });
  it('formats the adapted roots and bass in Latin notation', () => {
    const context: TranspositionContext = { originalKey: major, soundingKey: minor, capoOffset: 0, notation: 'latin' };
    const result = transposeSong(parseChordPro('[C/E]a [G7/B]b').lines, context);
    expect(result.lines[0]?.segments.map((segment) => segment.chord)).toEqual(['Dom/Mib', 'Solm7/Sib']);
  });
  it('keeps tonic pitch and capo correct for both directions across every root, target and capo', () => {
    for (const sourceMode of ['major', 'minor'] as const) {
      for (let original = 0; original < 12; original++) {
        const tonic = spellNote(original, false);
        const source = parseChordPro(`[${tonic}${sourceMode === 'minor' ? 'm' : ''}]Luz`).lines;
        for (let target = 0; target < 12; target++) {
          for (let capo = 0; capo < 12; capo++) {
            const result = transposeSong(source, {
              originalKey: { tonic, mode: sourceMode },
              soundingKey: { tonic: spellNote(target, false), mode: sourceMode === 'major' ? 'minor' : 'major' },
              capoOffset: validateCapo(capo), notation: 'american',
            });
            const chord = parseChord(result.lines[0]?.segments[0]?.chord ?? '');
            expect(chord).not.toBeNull();
            expect(noteIndex(chord!.root)).toBe(pitchClass(target - capo));
            expect(chord!.suffix).toBe(sourceMode === 'major' ? 'm' : '');
          }
        }
      }
    }
  });
});
