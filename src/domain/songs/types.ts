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
export type SongSort = 'title-asc' | 'title-desc' | 'created' | 'updated' | 'opened';
export interface LibraryOptions {
  readonly tonic?: MusicalKey['tonic'] | undefined;
  readonly mode?: MusicalKey['mode'] | undefined;
  readonly sort?: SongSort;
}
export interface SongQuery extends LibraryOptions { readonly text: string; readonly filter: LibraryFilter }
