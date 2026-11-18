import { create } from 'zustand';
import { createViewerSlice, type ViewerSlice } from '@/features/viewer/viewer-slice';
import { createThemeSlice, type ThemeSlice } from '@/theme/theme-slice';
import { createNavigationSlice, type NavigationSlice } from './navigation-slice';

export type Stage1Store = ThemeSlice & NavigationSlice & ViewerSlice;

export const useAppStore = create<Stage1Store>()((...args) => ({
  ...createViewerSlice(...args),
  ...createThemeSlice(...args),
  ...createNavigationSlice(...args),
}));
