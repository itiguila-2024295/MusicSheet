import type { MusicalKey, NoteName, PitchClass } from './types';

const NATURALS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 } as const;
const SHARPS: readonly NoteName[] = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS: readonly NoteName[] = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const FLAT_KEYS = new Set([1, 3, 5, 8, 10]);
// C, D, Eb, F, G and Bb minor use flat signatures. Prefer Eb minor over
// its six-sharp equivalent, D# minor, to keep the existing Eb capo spelling.
const FLAT_MINOR_KEYS = new Set([0, 2, 3, 5, 7, 10]);

export function pitchClass(value: number): PitchClass {
  if (!Number.isInteger(value)) throw new RangeError('Pitch must be an integer');
  return ((value % 12 + 12) % 12) as PitchClass;
}

export function noteIndex(note: string): PitchClass {
  const match = /^([A-G])([#b]?)$/.exec(note);
  if (!match) throw new Error(`Invalid note: ${note}`);
  const root = match[1] as keyof typeof NATURALS;
  return pitchClass(NATURALS[root] + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0));
}

export function prefersFlats(index: number, mode: MusicalKey['mode'] = 'major'): boolean {
  return (mode === 'minor' ? FLAT_MINOR_KEYS : FLAT_KEYS).has(pitchClass(index));
}

export function spellNote(index: number, flats: boolean): NoteName {
  return (flats ? FLATS : SHARPS)[pitchClass(index)]!;
}
