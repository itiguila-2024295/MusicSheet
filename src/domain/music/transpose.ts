import { getShapeKey } from './capo';
import { parseChord } from './chord-parser';
import { noteIndex, prefersFlats, spellNote } from './key-spelling';
import { formatNote } from './notation';
import type { ParsedChordLine, TranspositionContext } from './types';

export function transposeLines(lines: readonly ParsedChordLine[], context: TranspositionContext): readonly ParsedChordLine[] {
  const shape = getShapeKey(context.soundingKey, context.capoOffset);
  const shapeIndex = noteIndex(shape.tonic);
  const delta = shapeIndex - noteIndex(context.originalKey.tonic);
  const flats = prefersFlats(shapeIndex);
  const note = (root: string) => formatNote(spellNote(noteIndex(root) + delta, flats), context.notation);
  return lines.map((line) => line.type === 'section' ? line : {
    type: 'lyric',
    segments: line.segments.map((segment) => {
      const chord = segment.chord === null ? null : parseChord(segment.chord);
      return { ...segment, chord: chord ? note(chord.root) + chord.suffix + (chord.bass ? '/' + note(chord.bass) : '') : segment.chord };
    }),
  });
}
