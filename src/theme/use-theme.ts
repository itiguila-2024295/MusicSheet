import { useAppStore } from '@/state/app-store';
import { themes } from './tokens';

export function useTheme() {
  return themes[useAppStore((state) => state.theme)];
}
