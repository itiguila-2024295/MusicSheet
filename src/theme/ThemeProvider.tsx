import type { PropsWithChildren } from 'react';
import { useEffect, useMemo } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { View } from 'react-native';
import { vars } from 'nativewind';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { rgbChannels } from './tokens';
import { useTheme } from './use-theme';
import type { ThemeTokens } from './types';

export function ThemeProvider({ children, override }: PropsWithChildren<{ override?: ThemeTokens }>) {
  const selected = useTheme();
  const tokens = override ?? selected;
  const variables = useMemo(() => vars(Object.fromEntries(
    ['bg', 'surf', 'ink', 'mute', 'line', 'acc', 'accsoft', 'onacc'].map((key) => [
      `--${key}`, rgbChannels(tokens[key as keyof Pick<typeof tokens, 'bg' | 'surf' | 'ink' | 'mute' | 'line' | 'acc' | 'accsoft' | 'onacc'>]),
    ]),
  )), [tokens]);
  const navigationTheme = useMemo(() => {
    const base = tokens.colorScheme === 'dark' ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: tokens.bg, card: tokens.surf, text: tokens.ink, border: tokens.line, primary: tokens.acc } };
  }, [tokens]);
  useEffect(() => { void SystemUI.setBackgroundColorAsync(tokens.bg).catch(() => undefined); }, [tokens.bg]);
  return <View style={[{ flex: 1, backgroundColor: tokens.bg }, variables]}>
    <StatusBar style={tokens.colorScheme === 'dark' ? 'light' : 'dark'} />
    <NavigationThemeProvider value={navigationTheme}>{children}</NavigationThemeProvider>
  </View>;
}
