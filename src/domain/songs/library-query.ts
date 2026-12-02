import { noteIndex } from '../music/key-spelling';
import type { NoteName } from '../music/types';
import type { Song } from './types';

export function equivalentTonics(tonic: NoteName): readonly NoteName[] {
  const names: NoteName[] = [];
  for (const letter of ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const) {
    for (const accidental of ['', '#', 'b'] as const) {
      const name: NoteName = `${letter}${accidental}`;
      if (noteIndex(name) === noteIndex(tonic)) names.push(name);
    }
  }
  return names;
}

const titles = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
export function sortSongsByTitle(songs: readonly Song[], descending: boolean): readonly Song[] {
  return [...songs].sort((a, b) => (descending ? -1 : 1) * titles.compare(a.title, b.title) || a.id.localeCompare(b.id));
}
