export type ThemeName = 'guitarra' | 'piano' | 'chelo' | 'stage';
export type AppThemeName = Exclude<ThemeName, 'stage'>;
export type HexColor = `#${string}`;

export interface ThemeTokens {
  readonly bg: HexColor;
  readonly surf: HexColor;
  readonly ink: HexColor;
  readonly mute: HexColor;
  readonly line: HexColor;
  readonly acc: HexColor;
  readonly accsoft: HexColor;
  readonly onacc: HexColor;
  readonly page: HexColor;
  readonly card: HexColor;
  readonly colorScheme: 'light' | 'dark';
}
