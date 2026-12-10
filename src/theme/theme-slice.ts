import type { StateCreator } from 'zustand';
import type { AppThemeName } from './types';

export interface ThemeSlice {
  theme: AppThemeName;
  setTheme(theme: AppThemeName): void;
}

export const createThemeSlice: StateCreator<ThemeSlice, [], [], ThemeSlice> = (set) => ({
  theme: 'guitarra',
  setTheme: (theme) => set({ theme }),
});
