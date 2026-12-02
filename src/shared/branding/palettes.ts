import type { AppThemeName } from '@/theme/types';

export const brandPalettes = {
  guitarra: { background: '#7A3F1C', foreground: '#F7EFE3', accent: '#E3B26A', dim: '#4A2410' },
  piano: { background: '#0A0A0A', foreground: '#F2EEE4', accent: '#D8C9A3', dim: '#2A2927' },
  chelo: { background: '#2B1C18', foreground: '#F1E3D3', accent: '#E0A663', dim: '#4A332B' },
} satisfies Record<AppThemeName, { background: string; foreground: string; accent: string; dim: string }>;
