import type { ParsedChord } from './chord-parser';
import { noteIndex, pitchClass, prefersFlats, spellNote } from './key-spelling';
import type { MusicalKey, NoteName } from './types';

type Mode = MusicalKey['mode'];

const SCALES: Record<Mode, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};
const CHORD_TONES: Record<string, readonly number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6],
  maj7: [0, 4, 7, 11], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10],
};
const ALIASES: Record<string, string> = { M: '', min: 'm', '-': 'm', '°': 'dim', M7: 'maj7', 'Δ7': 'maj7', min7: 'm7', '-7': 'm7', 'ø7': 'm7b5', 'ø': 'm7b5' };

function intervals(mode: Mode, degree: number, count: number): readonly number[] {
  const scale = SCALES[mode];
  return Array.from({ length: count }, (_, index) =>
    pitchClass(scale[(degree + index * 2) % 7]! - scale[degree]!));
}

function equalNotes(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function scaleNote(key: MusicalKey, degree: number): NoteName {
  const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
  const rootLetter = key.tonic[0];
  const letter = letters[(letters.findIndex((value) => value === rootLetter) + degree) % 7]!;
  const desired = pitchClass(noteIndex(key.tonic) + SCALES[key.mode][degree]!);
  const offset = pitchClass(desired - noteIndex(letter));
  if (offset === 0) return letter;
  if (offset === 1) return `${letter}#`;
  if (offset === 11) return `${letter}b`;
  // The app's note contract supports single accidentals, so avoid double accidentals.
  return spellNote(desired, prefersFlats(noteIndex(key.tonic) + (key.mode === 'minor' ? 3 : 0)));
}

export interface ModeAdaptation {
  readonly chord: ParsedChord;
  readonly adapted: boolean;
}

/** Reharmonize diatonic triads/sevenths by degree between major and natural minor. */
export function adaptChordMode(chord: ParsedChord, originalKey: MusicalKey, targetKey: MusicalKey): ModeAdaptation {
  const sourceScale = SCALES[originalKey.mode];
  const sourceTonic = noteIndex(originalKey.tonic);
  const degree = sourceScale.indexOf(pitchClass(noteIndex(chord.root) - sourceTonic));
  const suffix = ALIASES[chord.suffix] ?? chord.suffix;
  const tones = CHORD_TONES[suffix];
  const bassDegree = chord.bass ? sourceScale.indexOf(pitchClass(noteIndex(chord.bass) - sourceTonic)) : null;
  if (degree < 0 || !tones || !equalNotes(tones, intervals(originalKey.mode, degree, tones.length)) || bassDegree === -1) {
    return { chord, adapted: false };
  }
  const targetTones = intervals(targetKey.mode, degree, tones.length);
  const targetSuffix = Object.keys(CHORD_TONES).find((value) => equalNotes(CHORD_TONES[value]!, targetTones));
  if (targetSuffix === undefined) return { chord, adapted: false };
  return {
    adapted: true,
    chord: { root: scaleNote(targetKey, degree), suffix: targetSuffix,
      bass: bassDegree === null ? null : scaleNote(targetKey, bassDegree) },
  };
}
