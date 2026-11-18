import { useEffect, useRef } from 'react';
import { AppState, type ScrollView } from 'react-native';
import type { ComponentRef, RefObject } from 'react';
import { useAppStore } from '@/state/app-store';

export function useAutoScroll(scrollRef: RefObject<ComponentRef<typeof ScrollView> | null>) {
  const position = useRef(0);
  const contentHeight = useRef(0);
  const viewportHeight = useRef(0);
  const enabled = useAppStore((state) => state.autoScrollEnabled);
  const speed = useAppStore((state) => state.autoScrollPixelsPerSecond);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') useAppStore.getState().setAutoScrollEnabled(false);
    });
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let last: number | null = null;
    let offset = position.current;
    const tick = (now: number) => {
      const elapsed = last === null ? 0 : Math.min(100, now - last);
      last = now;
      const end = Math.max(0, contentHeight.current - viewportHeight.current);
      if (contentHeight.current > 0 && viewportHeight.current > 0) {
        offset = Math.min(end, offset + speed * elapsed / 1000);
        scrollRef.current?.scrollTo({ y: offset, animated: false });
        if (offset >= end) { useAppStore.getState().setAutoScrollEnabled(false); return; }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled, speed, scrollRef]);
  return {
    setPosition: (value: number) => { position.current = value; },
    setContentHeight: (value: number) => { contentHeight.current = value; },
    setViewportHeight: (value: number) => { viewportHeight.current = value; },
  };
}
