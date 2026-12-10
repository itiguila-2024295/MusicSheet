import type { Song, SongDraft, SongQuery } from './types';

export interface SongRepository {
  list(query: SongQuery): Promise<readonly Song[]>;
  get(id: string): Promise<Song | null>;
  create(draft: SongDraft): Promise<Song>;
  update(id: string, draft: SongDraft): Promise<Song>;
  setFavorite(id: string, favorite: boolean): Promise<void>;
  markOpened(id: string, openedAt: number): Promise<void>;
  delete(id: string): Promise<void>;
  deleteMany(ids: readonly string[]): Promise<void>;
}
