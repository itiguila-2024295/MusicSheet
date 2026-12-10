import { noteIndex, prefersFlats, spellNote } from './key-spelling';
import type { MusicalKey, NotationSystem } from './types';

const LATIN = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' } as const;

export function formatNote(note: string, notation: NotationSystem): string {
  if (notation === 'american') return note;
  const root = note[0] as keyof typeof LATIN;
  return LATIN[root] ? LATIN[root] + note.slice(1) : note;
}

export function formatKey(key: MusicalKey, notation: NotationSystem): string {
  const index = noteIndex(key.tonic);
  return formatNote(spellNote(index, prefersFlats(index, key.mode)), notation) + (key.mode === 'minor' ? 'm' : '');
}
