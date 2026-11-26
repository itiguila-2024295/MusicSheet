import { createReadingSlice, type ReadingSlice } from '@/features/viewer/reading-slice';
import { create } from 'zustand';
import { createViewerSlice, type ViewerSlice } from '@/features/viewer/viewer-slice';
import { createThemeSlice, type ThemeSlice } from '@/theme/theme-slice';
import { createNavigationSlice, type NavigationSlice } from './navigation-slice';
import { createSessionSlice, type SessionSlice } from '@/features/stage/session-slice';

export type Stage1Store = ThemeSlice & NavigationSlice & ViewerSlice;

export type AppStore = Stage1Store & SessionSlice & ReadingSlice;
export const useAppStore = create<AppStore>()((...args) => ({
  ...createViewerSlice(...args),
  ...createThemeSlice(...args),
  ...createNavigationSlice(...args),
  ...createSessionSlice(...args),
  ...createReadingSlice(...args),
}));
