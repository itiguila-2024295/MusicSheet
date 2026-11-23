import type { CapoOffset, MusicalKey } from '../music/types';
import type { Song } from '../songs/types';

export interface Setlist {
  readonly id: string;
  readonly name: string;
  readonly createdAt: number;
  readonly updatedAt: number;
}
export interface SetlistItem {
  readonly id: string;
  readonly setlistId: string;
  readonly songId: string;
  readonly position: number;
  readonly soundingKey: MusicalKey | null;
  readonly capoOffset: CapoOffset;
}
export interface SessionEntry { readonly item: SetlistItem; readonly song: Song }
export interface ActiveSession {
  readonly setlistId: string;
  readonly name: string;
  readonly entries: readonly SessionEntry[];
  readonly activeItemId: string;
}
