import type { NoteName } from './types';

export interface ParsedChord {
  readonly root: NoteName;
  readonly suffix: string;
  readonly bass: NoteName | null;
}

export function parseChord(chord: string): ParsedChord | null {
  const match = /^([A-G][#b]?)((?:(?:maj|min|dim|aug|sus|add|omit|no|m|M|Δ|ø|°|\+|-)|[0-9#b(),])*)(?:\/([A-G][#b]?))?$/.exec(chord);
  if (!match) return null;
  return { root: match[1] as NoteName, suffix: match[2] ?? '', bass: (match[3] as NoteName | undefined) ?? null };
}
