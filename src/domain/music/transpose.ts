import { getShapeKey } from './capo';
import { parseChord } from './chord-parser';
import { noteIndex, prefersFlats, spellNote } from './key-spelling';
import { formatNote } from './notation';
import { adaptChordMode } from './mode-adaptation';
import type { ParsedChordLine, TranspositionContext } from './types';

export function transposeSong(lines: readonly ParsedChordLine[], context: TranspositionContext): { lines: readonly ParsedChordLine[]; preservedChords: readonly string[] } {
  const shape = getShapeKey(context.soundingKey, context.capoOffset);
  const shapeIndex = noteIndex(shape.tonic);
  const delta = shapeIndex - noteIndex(context.originalKey.tonic);
  const flats = prefersFlats(shapeIndex);
  const modeChanged = context.originalKey.mode !== context.soundingKey.mode;
  const preservedChords = new Set<string>();
  const note = (root: string) => formatNote(delta === 0 ? root : spellNote(noteIndex(root) + delta, flats), context.notation);
  const formatChord = (chord: NonNullable<ReturnType<typeof parseChord>>, formatter: (root: string) => string) =>
    formatter(chord.root) + chord.suffix + (chord.bass ? '/' + formatter(chord.bass) : '');
  const output = lines.map((line): ParsedChordLine => line.type === 'section' ? line : {
    type: 'lyric',
    segments: line.segments.map((segment) => {
      const chord = segment.chord === null ? null : parseChord(segment.chord);
      if (!chord) return segment;
      if (modeChanged) {
        const adaptation = adaptChordMode(chord, context.originalKey, shape);
        if (adaptation.adapted) return { ...segment, chord: formatChord(adaptation.chord, (root) => formatNote(root, context.notation)) };
        preservedChords.add(segment.chord!);
      }
      return { ...segment, chord: formatChord(chord, note) };
    }),
  });
  return { lines: output, preservedChords: [...preservedChords] };
}

export function transposeLines(lines: readonly ParsedChordLine[], context: TranspositionContext): readonly ParsedChordLine[] {
  return transposeSong(lines, context).lines;
}
