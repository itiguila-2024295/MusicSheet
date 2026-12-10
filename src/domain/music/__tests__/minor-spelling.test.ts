import { describe, expect, it } from 'vitest';
import { getShapeKey, validateCapo } from '../capo';
import { parseChord } from '../chord-parser';
import { parseChordPro } from '../chordpro-parser';
import { noteIndex, pitchClass, prefersFlats, spellNote } from '../key-spelling';
import { formatKey } from '../notation';
import { transposeSong } from '../transpose';
import type { MusicalKey, ParsedChordLine } from '../types';

function chords(lines: readonly ParsedChordLine[]): readonly (string | null)[] {
  return lines.flatMap((line) => line.segments.map((segment) => segment.chord));
}

describe('mode-aware enharmonic spelling', () => {
  it('uses the established major signatures and conventional minor spellings across all pitch classes', () => {
    const major = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    const minor = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
    for (let index = 0; index < 12; index++) {
      expect(spellNote(index, prefersFlats(index))).toBe(major[index]);
      expect(spellNote(index, prefersFlats(index, 'major'))).toBe(major[index]);
      expect(spellNote(index, prefersFlats(index, 'minor'))).toBe(minor[index]);
      expect(prefersFlats(index - 12, 'minor')).toBe(prefersFlats(index + 12, 'minor'));
    }
    expect(prefersFlats(7, 'major')).toBe(false);
    expect(prefersFlats(7, 'minor')).toBe(true);
    expect(prefersFlats(9, 'minor')).toBe(false);
  });

  it('writes the three Cantemos juntos progressions in G minor without changing their qualities or order', () => {
    const source = parseChordPro('[Ab] [Eb] [C#] [C]\n[Ab] [Eb] [C7] [Fm]\n[Ab] [Eb] [C] [C#] [C]').lines;
    const output = transposeSong(source, { originalKey: { tonic: 'F', mode: 'minor' }, soundingKey: { tonic: 'G', mode: 'minor' }, capoOffset: 0, notation: 'american' });
    expect(output.lines.map((line) => line.segments.map((segment) => segment.chord))).toEqual([
      ['Bb', 'F', 'Eb', 'D'], ['Bb', 'F', 'D7', 'Gm'], ['Bb', 'F', 'D', 'Eb', 'D'],
    ]);
    expect(output.preservedChords).toEqual([]);
  });

  it('applies the written shape key with capo to roots, slash basses, alternative chords and Latin labels', () => {
    const source = parseChordPro('[Ab/Eb|alt=C#/Ab|beats=8|hits=3|note=corte]Luz [C7]hoy').lines;
    const context = { originalKey: { tonic: 'F', mode: 'minor' } as MusicalKey, soundingKey: { tonic: 'A', mode: 'minor' } as MusicalKey, capoOffset: validateCapo(2) };
    expect(getShapeKey(context.soundingKey, context.capoOffset)).toEqual({ tonic: 'G', mode: 'minor' });
    const american = transposeSong(source, { ...context, notation: 'american' });
    expect(american.lines[0]!.segments[0]).toEqual({ chord: 'Bb/F', alternative: 'Eb/Bb', beats: 8, hits: 3, annotation: 'corte', lyric: 'Luz ' });
    expect(chords(american.lines)).toEqual(['Bb/F', 'D7']);
    const latin = transposeSong(source, { ...context, notation: 'latin' });
    expect(latin.lines[0]!.segments[0]).toMatchObject({ chord: 'Sib/Fa', alternative: 'Mib/Sib' });
    expect(chords(latin.lines)).toEqual(['Sib/Fa', 'Re7']);
    expect(formatKey({ tonic: 'Db', mode: 'minor' }, 'latin')).toBe('Do#m');
    expect(formatKey({ tonic: 'Eb', mode: 'minor' }, 'american')).toBe('Ebm');
  });

  it('preserves the sounding pitch and suffix of every root and bass across both modes, all target keys and capo positions', () => {
    const source = parseChordPro('[C#7/G#|alt=D#maj7/A#|beats=8|hits=3|note=corte]Luz').lines;
    for (const mode of ['major', 'minor'] as const) {
      for (let original = 0; original < 12; original++) {
        for (let target = 0; target < 12; target++) {
          for (let capo = 0; capo < 12; capo++) {
            const context = { originalKey: { tonic: spellNote(original, false), mode }, soundingKey: { tonic: spellNote(target, false), mode }, capoOffset: validateCapo(capo), notation: 'american' as const };
            const segment = transposeSong(source, context).lines[0]!.segments[0]!;
            const actual = parseChord(segment.chord!)!;
            const alternative = parseChord(segment.alternative!)!;
            const delta = pitchClass(target - capo) - original;
            expect(noteIndex(actual.root)).toBe(pitchClass(1 + delta));
            expect(noteIndex(actual.bass!)).toBe(pitchClass(8 + delta));
            expect(actual.suffix).toBe('7');
            expect(noteIndex(alternative.root)).toBe(pitchClass(3 + delta));
            expect(noteIndex(alternative.bass!)).toBe(pitchClass(10 + delta));
            expect(alternative.suffix).toBe('maj7');
            expect(segment).toMatchObject({ lyric: 'Luz', beats: 8, hits: 3, annotation: 'corte' });
            if (mode === 'major') {
              const flats = prefersFlats(target - capo);
              const root = delta === 0 ? 'C#' : spellNote(1 + delta, flats);
              const bass = delta === 0 ? 'G#' : spellNote(8 + delta, flats);
              expect(segment.chord).toBe(`${root}7/${bass}`);
            }
          }
        }
      }
    }
  });

  it('restores the exact source spelling and annotations after repeated temporary key and mode changes', () => {
    const parsed = parseChordPro('{comment: Coro}\n{start_of_repeat: 2}\n[Ab/Eb]Luz  [C#|alt=Db|hits=2|note=–]de [C7]casa [Fm]\n{end_of_repeat}').lines;
    const snapshot = structuredClone(parsed);
    for (const line of parsed) { line.segments.forEach(Object.freeze); Object.freeze(line.segments); Object.freeze(line); }
    Object.freeze(parsed);
    const originalKey: MusicalKey = { tonic: 'F', mode: 'minor' };
    for (let i = 0; i < 20; i++) {
      for (const mode of ['major', 'minor'] as const) {
        transposeSong(parsed, { originalKey, soundingKey: { tonic: 'G', mode }, capoOffset: 0, notation: 'american' });
        transposeSong(parsed, { originalKey, soundingKey: { tonic: 'A', mode }, capoOffset: 2, notation: 'latin' });
      }
      const restored = transposeSong(parsed, { originalKey, soundingKey: originalKey, capoOffset: 0, notation: 'american' });
      expect(restored.lines).toEqual(snapshot);
      expect(restored.preservedChords).toEqual([]);
    }
    expect(parsed).toEqual(snapshot);
  });
});
