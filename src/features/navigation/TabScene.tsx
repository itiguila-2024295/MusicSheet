import { useCallback, useRef, type ComponentRef, type PropsWithChildren, type RefObject } from 'react';
import { Platform, View } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { useFocusEffect } from 'expo-router';
import { useTheme } from '@/theme/use-theme';

export type SceneBlurTarget = RefObject<ComponentRef<typeof View> | null>;

export function TabScene({ children, onFocus }: PropsWithChildren<{ onFocus: (target: SceneBlurTarget | undefined) => void }>) {
  const target = useRef<ComponentRef<typeof View>>(null);
  const theme = useTheme();
  const usesBlur = Platform.OS === 'ios';
  useFocusEffect(useCallback(() => { onFocus(usesBlur ? target : undefined); }, [onFocus, usesBlur]));
  // Android native stacks must receive their normal requestLayout propagation.
  // Expo's blur target inserts a native parent that deliberately swallows it.
  if (!usesBlur) return <View style={{ flex: 1, backgroundColor: theme.bg }}>{children}</View>;
  return <BlurTargetView ref={target} style={{ flex: 1, backgroundColor: theme.bg }}>{children}</BlurTargetView>;
}
