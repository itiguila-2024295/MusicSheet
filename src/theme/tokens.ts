import type { AppThemeName, ThemeTokens } from './types';

export const themes: Record<AppThemeName, ThemeTokens> = {
  guitarra: { bg: '#FAF7F2', surf: '#FFFFFF', ink: '#2B1D14', mute: '#7A6757', line: '#E6DCCD', acc: '#8A4B24', accsoft: '#F1E4D6', onacc: '#FFFFFF', page: '#EFE8DD', card: '#FFFFFF', colorScheme: 'light' },
  piano: { bg: '#0A0A0A', surf: '#171717', ink: '#F2EEE4', mute: '#8C877C', line: '#2A2927', acc: '#D8C9A3', accsoft: '#26241F', onacc: '#0A0A0A', page: '#050505', card: '#171717', colorScheme: 'dark' },
  chelo: { bg: '#1F1412', surf: '#2B1C18', ink: '#F1E3D3', mute: '#A58C7A', line: '#43302A', acc: '#E0A663', accsoft: '#3A2822', onacc: '#1F1412', page: '#150D0B', card: '#2B1C18', colorScheme: 'dark' },
};

export function rgbChannels(hex: string): string {
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16)).join(' ');
}
