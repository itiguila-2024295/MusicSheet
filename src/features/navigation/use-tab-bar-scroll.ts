import { useCallback, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useAppStore } from '@/state/app-store';
import { metrics } from '@/theme/metrics';

export function useTabBarScroll() {
  const previous = useRef(0);
  return useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = Math.max(0, event.nativeEvent.contentOffset.y);
    if (y < metrics.tabTopThreshold || y < previous.current - metrics.tabScrollThreshold) {
      useAppStore.getState().setTabBarCollapsed(false);
    } else if (y > previous.current + metrics.tabScrollThreshold) {
      useAppStore.getState().setTabBarCollapsed(true);
    }
    // Accumulate small frame deltas so slow auto-scroll also collapses the bar.
    if (Math.abs(y - previous.current) > metrics.tabScrollThreshold || y < metrics.tabTopThreshold) previous.current = y;
  }, []);
}
