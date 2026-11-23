import type { StateCreator } from 'zustand';
import type { ActiveSession, SessionEntry } from '@/domain/setlists/types';
import { moveSession } from '@/domain/setlists/session';

export interface SessionSlice {
  session: ActiveSession | null;
  startSession(id: string, name: string, entries: readonly SessionEntry[], firstItemId: string): void;
  nextSong(): void;
  previousSong(): void;
  goToItem(id: string): void;
  endSession(): void;
}
export const createSessionSlice: StateCreator<SessionSlice, [], [], SessionSlice> = (set) => ({
  session: null,
  startSession: (id, name, entries, firstItemId) => {
    if (!entries.length || !entries.some((entry) => entry.item.id === firstItemId) || entries.some((entry) => entry.item.setlistId !== id)) throw new Error('Invalid setlist session');
    set({ session: { setlistId: id, name, entries: entries.map((entry) => ({ item: { ...entry.item }, song: { ...entry.song } })), activeItemId: firstItemId } });
  },
  nextSong: () => set((state) => ({ session: state.session ? moveSession(state.session, 1) : null })),
  previousSong: () => set((state) => ({ session: state.session ? moveSession(state.session, -1) : null })),
  goToItem: (id) => set((state) => ({ session: state.session?.entries.some((entry) => entry.item.id === id) ? { ...state.session, activeItemId: id } : state.session })),
  endSession: () => set({ session: null }),
});
