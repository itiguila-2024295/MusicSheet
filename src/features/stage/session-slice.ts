import type { StateCreator } from 'zustand';
import type { ActiveSession, SessionEntry } from '../../domain/setlists/types';
import { moveSession } from '../../domain/setlists/session';
import { insertLiveSong } from '../../domain/setlists/live-session';
import type { Song } from '../../domain/songs/types';
import type { MusicalKey } from '../../domain/music/types';
import { noteIndex } from '../../domain/music/key-spelling';

export interface SessionSlice {
  session: ActiveSession | null;
  sessionKeys: Record<string, MusicalKey>;
  sessionDirty: boolean;
  setLiveKey(key: MusicalKey | null): void;
  insertLiveSong(song: Song, itemId: string, playNow: boolean): void;
  startSession(id: string, name: string, entries: readonly SessionEntry[], firstItemId: string): void;
  nextSong(): void;
  previousSong(): void;
  goToItem(id: string): void;
  endSession(): void;
}
export const createSessionSlice: StateCreator<SessionSlice, [], [], SessionSlice> = (set) => ({
  session: null, sessionKeys: {}, sessionDirty: false,
  setLiveKey: (key) => {
    if (key) noteIndex(key.tonic);
    set((state) => {
      if (!state.session) return {};
      const sessionKeys = { ...state.sessionKeys };
      if (key) sessionKeys[state.session.activeItemId] = key; else delete sessionKeys[state.session.activeItemId];
      return { sessionKeys };
    });
  },
  insertLiveSong: (song, itemId, playNow) => set((state) => state.session ? { session: insertLiveSong(state.session, song, itemId, playNow), sessionDirty: true } : {}),
  startSession: (id, name, entries, firstItemId) => {
    if (!entries.length || !entries.some((entry) => entry.item.id === firstItemId) || entries.some((entry) => entry.item.setlistId !== id)) throw new Error('Invalid setlist session');
    set({ sessionKeys: {}, sessionDirty: false, session: { setlistId: id, name, entries: entries.map((entry) => ({ item: { ...entry.item }, song: { ...entry.song } })), activeItemId: firstItemId } });
  },
  nextSong: () => set((state) => ({ session: state.session ? moveSession(state.session, 1) : null })),
  previousSong: () => set((state) => ({ session: state.session ? moveSession(state.session, -1) : null })),
  goToItem: (id) => set((state) => ({ session: state.session?.entries.some((entry) => entry.item.id === id) ? { ...state.session, activeItemId: id } : state.session })),
  endSession: () => set({ session: null, sessionKeys: {}, sessionDirty: false }),
});
