import type { StateCreator } from 'zustand';
export interface ReadingSlice {
  viewerZoom: number; stageZoom: number;
  setReadingZoom(mode: 'viewer' | 'stage', zoom: number): void;
}
export const createReadingSlice: StateCreator<ReadingSlice, [], [], ReadingSlice> = (set) => ({
  viewerZoom: 1, stageZoom: 1,
  setReadingZoom: (mode, zoom) => {
    if (!Number.isFinite(zoom)) return;
    const value = Math.round(Math.max(0.65, Math.min(2, zoom)) * 100) / 100;
    set(mode === 'viewer' ? { viewerZoom: value } : { stageZoom: value });
  },
});
