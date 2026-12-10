import type { StateCreator } from 'zustand';

export interface NavigationSlice {
  tabBarCollapsed: boolean;
  setTabBarCollapsed(collapsed: boolean): void;
}

export const createNavigationSlice: StateCreator<NavigationSlice, [], [], NavigationSlice> = (set) => ({
  tabBarCollapsed: false,
  setTabBarCollapsed: (collapsed) => set({ tabBarCollapsed: collapsed }),
});
