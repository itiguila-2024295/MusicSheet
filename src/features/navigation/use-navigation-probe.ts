import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useFocusEffect, useIsFocused } from 'expo-router';
import type { LayoutChangeEvent } from 'react-native';

type ScreenName = 'song' | 'setlist';
type Phase = 'loading' | 'ready' | 'error';
interface NavigationRecord {
  screen: ScreenName; event: 'focus' | 'blur' | 'phase' | 'layout' | 'slow';
  at: number; elapsed: number; phase: Phase; width: number; height: number;
}
const records: NavigationRecord[] = [];
/** Bounded, in-memory diagnostics. No song IDs, lyrics, credentials or titles. */
export function getNavigationTrace(): readonly NavigationRecord[] { return [...records]; }

export function useNavigationProbe(screen: ScreenName, phase: Phase) {
  const focused = useIsFocused();
  const state = useRef({ phase, width: 0, height: 0, started: 0 });
  useLayoutEffect(() => { state.current.phase = phase; }, [phase]);
  const record = useCallback((event: NavigationRecord['event']) => {
    const now = performance.now();
    const entry: NavigationRecord = { screen, event, at: Math.round(now), elapsed: state.current.started ? Math.round(now - state.current.started) : 0, phase: state.current.phase, width: state.current.width, height: state.current.height };
    records.push(entry); if (records.length > 120) records.shift();
    if (__DEV__ || event === 'slow' || entry.phase === 'error') console.info('[CancioneroNavigation]', JSON.stringify(entry));
  }, [screen]);
  useFocusEffect(useCallback(() => {
    state.current.started = performance.now(); record('focus');
    const timer = setTimeout(() => {
      if (state.current.phase === 'loading' || state.current.width <= 0 || state.current.height <= 0) record('slow');
    }, 1500);
    return () => { clearTimeout(timer); record('blur'); };
  }, [record]));
  useEffect(() => { if (focused) record('phase'); }, [phase, focused, record]);
  return useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    state.current.width = width; state.current.height = height;
    record('layout');
  }, [record]);
}
