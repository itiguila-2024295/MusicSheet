import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, interpolateColor, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Rect } from 'react-native-svg';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useAppStore } from '@/state/app-store';
import { BrandLogo, type LogoPart } from '@/shared/branding/BrandLogo';
import { brandPalettes } from '@/shared/branding/palettes';
import type { AppThemeName } from '@/theme/types';
import { canRevealStartup, type InitializationState } from './startup-policy';

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const DURATION = 1800;

function IntroKey({ part, delay, theme, progress }: { part: LogoPart; delay: number; theme: AppThemeName; progress: SharedValue<number> }) {
  const colors = brandPalettes[theme];
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [delay, delay + 260], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(progress.value, [delay, delay + 300], [-16, 0], 'clamp') + (part === 'center' ? interpolate(progress.value, [650, 820, 1020], [0, 4, 0], 'clamp') : 0) }],
  }));
  const props = useAnimatedProps(() => ({ fill: interpolateColor(progress.value, [650, 900], [colors.foreground, colors.accent]) }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>
    {part === 'center' ? <Svg width={132} height={132} viewBox="0 0 120 120"><AnimatedRect x={46} y={26} width={24} height={68} rx={6} animatedProps={props} /></Svg> : <BrandLogo theme={theme} size={132} part={part} />}
  </Animated.View>;
}

function IntroRing({ delay, color, progress }: { delay: number; color: string; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [delay, delay + 80, delay + 650], [0, 0.6, 0], 'clamp'),
    transform: [{ scale: interpolate(progress.value, [delay, delay + 650], [0.5, 3.4], 'clamp') }],
  }));
  return <Animated.View style={[{ position: 'absolute', width: 44, height: 44, left: 44, top: 44, borderRadius: 22, borderWidth: 1.5, borderColor: color }, style]} />;
}

export function StartupIntro({ fontsReady, state, onFinish }: { fontsReady: boolean; state: InitializationState; onFinish: () => void }) {
  const selected = useAppStore((value) => value.theme);
  const theme = state === 'loading' ? 'piano' : selected;
  const colors = brandPalettes[theme];
  const reduceMotion = useReducedMotion();
  const [complete, setComplete] = useState(false);
  const progress = useSharedValue(reduceMotion ? DURATION : 0);
  const opacity = useSharedValue(1);
  const background = useSharedValue('#0A0A0A');
  useEffect(() => {
    if (!fontsReady) return;
    const frame = requestAnimationFrame(() => { void SplashScreen.hideAsync().catch(() => undefined); });
    progress.value = withTiming(DURATION, { duration: reduceMotion ? 0 : DURATION, easing: Easing.linear }, (finished) => { if (finished) scheduleOnRN(setComplete, true); });
    return () => { cancelAnimationFrame(frame); cancelAnimation(progress); };
  }, [fontsReady, progress, reduceMotion]);
  useEffect(() => { background.value = withTiming(colors.background, { duration: reduceMotion ? 0 : 220 }); }, [background, colors.background, reduceMotion]);
  const reveal = canRevealStartup(fontsReady, state, complete);
  useEffect(() => {
    if (!reveal) return;
    opacity.value = withTiming(0, { duration: reduceMotion ? 0 : 180 }, (finished) => { if (finished) scheduleOnRN(onFinish); });
    return () => cancelAnimation(opacity);
  }, [reveal, opacity, onFinish, reduceMotion]);
  const surface = useAnimatedStyle(() => ({ opacity: opacity.value, backgroundColor: background.value }));
  const logo = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(progress.value, [900, 1300], [0, -10], 'clamp') }] }));
  const word = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [1000, 1400], [0, 1], 'clamp'), transform: [{ translateY: interpolate(progress.value, [1000, 1400], [10, 0], 'clamp') }] }));
  return <Animated.View accessibilityViewIsModal accessibilityLabel="Iniciando Cancionero" style={[StyleSheet.absoluteFill, { zIndex: 10, justifyContent: 'center', alignItems: 'center' }, surface]}>
    <StatusBar style="light" />
    <Animated.View style={[{ alignItems: 'center' }, logo]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 132, height: 132 }}>
        {!reduceMotion && <><IntroRing delay={700} color={colors.accent} progress={progress} /><IntroRing delay={900} color={colors.accent} progress={progress} /></>}
        <IntroKey part="left" delay={0} theme={theme} progress={progress} />
        <IntroKey part="right" delay={180} theme={theme} progress={progress} />
        <IntroKey part="center" delay={90} theme={theme} progress={progress} />
        <IntroKey part="blackLeft" delay={360} theme={theme} progress={progress} />
        <IntroKey part="blackRight" delay={470} theme={theme} progress={progress} />
      </View>
      {fontsReady && <Animated.Text style={[{ fontFamily: 'Newsreader_600SemiBold', fontSize: 38, color: colors.foreground, marginTop: 10 }, word]}>Cancionero</Animated.Text>}
    </Animated.View>
    {complete && state === 'loading' && <ActivityIndicator accessibilityLabel="Preparando tu repertorio" color={colors.accent} style={{ position: 'absolute', bottom: 72 }} />}
  </Animated.View>;
}
