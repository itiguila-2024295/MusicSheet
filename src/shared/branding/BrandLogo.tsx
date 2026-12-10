import Svg, { G, Rect } from 'react-native-svg';
import type { AppThemeName } from '@/theme/types';
import { brandPalettes } from './palettes';

export type LogoPart = 'left' | 'center' | 'right' | 'blackLeft' | 'blackRight';
export function BrandLogo({ theme, size = 48, part, centerColor }: { theme: AppThemeName; size?: number; part?: LogoPart; centerColor?: string }) {
  const colors = brandPalettes[theme];
  const blackKey = (x: number) => <G><Rect x={x} y={22} width={18} height={42} rx={5} fill={colors.background} stroke={colors.background} strokeWidth={4} /><Rect x={x + 2} y={24} width={14} height={38} rx={4} fill={colors.dim} /></G>;
  return <Svg width={size} height={size} viewBox="0 0 120 120" accessible={false}>
    <G transform="translate(2 3)">
    {(!part || part === 'left') && <Rect x={18} y={26} width={24} height={68} rx={6} fill={colors.foreground} />}
    {(!part || part === 'right') && <Rect x={74} y={26} width={24} height={68} rx={6} fill={colors.foreground} />}
    {(!part || part === 'center') && <Rect x={46} y={26} width={24} height={68} rx={6} fill={centerColor ?? colors.accent} />}
    {(!part || part === 'blackLeft') && blackKey(35)}
    {(!part || part === 'blackRight') && blackKey(63)}
    </G>
  </Svg>;
}
