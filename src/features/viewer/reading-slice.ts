import type { StateCreator } from 'zustand';
export interface ReadingSlice {
  viewerZoom: number; stageZoom: number;
  showBeats: boolean;
  stageControlsVisible: boolean; stageDockVisible: boolean;
  setStageControlsVisible(value: boolean): void;
  setStageDockVisible(value: boolean): void;
  setShowBeats(value: boolean): void;
  setReadingZoom(mode: 'viewer' | 'stage', zoom: number): void;
}
export const createReadingSlice: StateCreator<ReadingSlice, [], [], ReadingSlice> = (set) => ({
  viewerZoom: 1, stageZoom: 1,
  showBeats: false, setShowBeats: (showBeats) => set({ showBeats }),
  stageControlsVisible: false, stageDockVisible: true,
  setStageControlsVisible: (stageControlsVisible) => set({ stageControlsVisible }),
  setStageDockVisible: (stageDockVisible) => set({ stageDockVisible }),
  setReadingZoom: (mode, zoom) => {
    if (!Number.isFinite(zoom)) return;
    const value = Math.round(Math.max(0.65, Math.min(2, zoom)) * 100) / 100;
    set(mode === 'viewer' ? { viewerZoom: value } : { stageZoom: value });
  },
});
