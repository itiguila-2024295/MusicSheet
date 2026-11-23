import type { Setlist, SetlistItem, SessionEntry } from './types';

export interface SetlistRepository {
  list(): Promise<readonly Setlist[]>;
  get(id: string): Promise<Setlist | null>;
  create(name: string): Promise<Setlist>;
  rename(id: string, name: string): Promise<void>;
  delete(id: string): Promise<void>;
  getEntries(id: string): Promise<readonly SessionEntry[]>;
  addItem(setlistId: string, songId: string): Promise<void>;
  updateItem(id: string, settings: Pick<SetlistItem, 'soundingKey' | 'capoOffset'>): Promise<void>;
  removeItem(id: string): Promise<void>;
  reorder(id: string, orderedItemIds: readonly string[]): Promise<void>;
}
