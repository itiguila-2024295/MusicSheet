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
  const flats = prefersFlats(shapeIndex, shape.mode);
  const modeChanged = context.originalKey.mode !== context.soundingKey.mode;
  const preservedChords = new Set<string>();
  const note = (root: string) => formatNote(delta === 0 ? root : spellNote(noteIndex(root) + delta, flats), context.notation);
  const formatChord = (chord: NonNullable<ReturnType<typeof parseChord>>, formatter: (root: string) => string) =>
    formatter(chord.root) + chord.suffix + (chord.bass ? '/' + formatter(chord.bass) : '');
  const convert = (symbol: string): string => {
    const chord = parseChord(symbol);
    if (!chord) return symbol;
    if (modeChanged) {
      const adaptation = adaptChordMode(chord, context.originalKey, shape);
      if (adaptation.adapted) return formatChord(adaptation.chord, (root) => formatNote(root, context.notation));
      preservedChords.add(symbol);
    }
    return formatChord(chord, note);
  };
  const output = lines.map((line): ParsedChordLine => line.type === 'section' ? line : {
    ...line,
    segments: line.segments.map((segment) => {
      return { ...segment, chord: segment.chord === null ? null : convert(segment.chord),
        ...(segment.alternative ? { alternative: convert(segment.alternative) } : {}) };
    }),
  });
  return { lines: output, preservedChords: [...preservedChords] };
}

export function transposeLines(lines: readonly ParsedChordLine[], context: TranspositionContext): readonly ParsedChordLine[] {
  return transposeSong(lines, context).lines;
}
