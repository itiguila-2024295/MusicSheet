import { noteIndex, pitchClass, prefersFlats, spellNote } from './key-spelling';
import type { CapoOffset, MusicalKey } from './types';

export function validateCapo(offset: number): CapoOffset {
  if (!Number.isInteger(offset) || offset < 0 || offset > 11) throw new RangeError('Capo must be between 0 and 11');
  return offset as CapoOffset;
}

export function getShapeKey(soundingKey: MusicalKey, capoOffset: CapoOffset): MusicalKey {
  const index = pitchClass(noteIndex(soundingKey.tonic) - validateCapo(capoOffset));
  return { tonic: spellNote(index, prefersFlats(index, soundingKey.mode)), mode: soundingKey.mode };
}
