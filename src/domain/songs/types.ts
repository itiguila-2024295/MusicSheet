import type { MusicalKey } from '../music/types';

export interface Song {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly chordPro: string;
  readonly originalKey: MusicalKey;
  readonly isFavorite: boolean;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly lastOpenedAt: number | null;
}

export type SongDraft = Pick<Song, 'title' | 'artist' | 'chordPro' | 'originalKey'>;
export type LibraryFilter = 'all' | 'favorites' | 'recent';
export interface SongQuery { readonly text: string; readonly filter: LibraryFilter }
