import { useCallback, useRef, type ComponentRef, type PropsWithChildren, type RefObject } from 'react';
import { View } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { useFocusEffect } from 'expo-router';

export type SceneBlurTarget = RefObject<ComponentRef<typeof View> | null>;

export function TabScene({ children, onFocus }: PropsWithChildren<{ onFocus: (target: SceneBlurTarget) => void }>) {
  const target = useRef<ComponentRef<typeof View>>(null);
  useFocusEffect(useCallback(() => { onFocus(target); }, [onFocus]));
  return <BlurTargetView ref={target} style={{ flex: 1 }}>{children}</BlurTargetView>;
}
