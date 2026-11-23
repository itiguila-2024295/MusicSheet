import type { StateCreator } from 'zustand';
import { validateCapo } from '@/domain/music/capo';
import { noteIndex } from '@/domain/music/key-spelling';
import type { CapoOffset, MusicalKey, NotationSystem } from '@/domain/music/types';
import type { Song } from '@/domain/songs/types';

export interface ViewerSlice {
  songId: string | null;
  soundingKey: MusicalKey | null;
  capoOffset: CapoOffset;
  notation: NotationSystem;
  autoScrollEnabled: boolean;
  autoScrollPixelsPerSecond: number;
  openSong(song: Song): void;
  setSoundingKey(key: MusicalKey): void;
  setMode(mode: MusicalKey['mode']): void;
  setCapoOffset(offset: CapoOffset): void;
  setNotation(notation: NotationSystem): void;
  setAutoScrollEnabled(enabled: boolean): void;
  setAutoScrollSpeed(pixelsPerSecond: number): void;
  closeSong(): void;
}

export const createViewerSlice: StateCreator<ViewerSlice, [], [], ViewerSlice> = (set) => ({
  songId: null, soundingKey: null, capoOffset: 0, notation: 'american',
  autoScrollEnabled: false, autoScrollPixelsPerSecond: 1000 / 60,
  openSong: (song) => set({ songId: song.id, soundingKey: song.originalKey, capoOffset: 0, autoScrollEnabled: false }),
  setSoundingKey: (key) => { noteIndex(key.tonic); set({ soundingKey: key }); },
  setMode: (mode) => set((state) => ({ soundingKey: state.soundingKey ? { ...state.soundingKey, mode } : null })),
  setCapoOffset: (offset) => set({ capoOffset: validateCapo(offset) }),
  setNotation: (notation) => set({ notation }),
  setAutoScrollEnabled: (enabled) => set({ autoScrollEnabled: enabled }),
  setAutoScrollSpeed: (speed) => {
    if (!Number.isFinite(speed) || speed < 4 || speed > 80) throw new RangeError('Scroll speed must be between 4 and 80');
    set({ autoScrollPixelsPerSecond: speed });
  },
  closeSong: () => set({ songId: null, soundingKey: null, capoOffset: 0, autoScrollEnabled: false }),
});
