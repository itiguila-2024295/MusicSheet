import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useEffect } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, useAnimatedValue } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { BlurView } from 'expo-blur';
import { Camera, ListMusic, Music, SlidersHorizontal } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { useAppStore } from '@/state/app-store';
import { useTheme } from '@/theme/use-theme';
import { fonts } from '@/theme/typography';
import type { SceneBlurTarget } from './TabScene';

export function FloatingTabBar({ state, emitter, navigateToTab, blurTarget }: BottomTabBarProps & { blurTarget: SceneBlurTarget | undefined }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const collapsed = useAppStore((value) => value.tabBarCollapsed);
  const motionReduced = useReducedMotion();
  const progress = useAnimatedValue(0);
  useEffect(() => {
    Animated.timing(progress, { toValue: collapsed ? 1 : 0, duration: motionReduced ? 0 : 300, useNativeDriver: false }).start();
  }, [collapsed, progress, motionReduced]);
  const active = state.routes[state.index]?.name;
  const items = [
    { key: '(library)', label: 'Canciones', icon: Music, available: true },
    { key: 'setlists', label: 'Setlists', icon: ListMusic, available: true },
    { key: 'scanner', label: 'Escáner', icon: Camera, available: true },
    { key: 'settings', label: 'Ajustes', icon: SlidersHorizontal, available: true },
  ];
  return <Animated.View style={{ position: 'absolute', bottom: insets.bottom + 14,
    left: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 46] }),
    right: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 46] }),
    borderRadius: 999, borderWidth: 1, borderColor: theme.line, overflow: 'hidden',
    padding: progress.interpolate({ inputRange: [0, 1], outputRange: [6, 4] }),
    boxShadow: '0px 8px 24px rgba(0,0,0,0.16)',
  }}>
    {Platform.OS === 'ios' && blurTarget && <BlurView tint={theme.colorScheme} intensity={36} blurTarget={blurTarget} style={StyleSheet.absoluteFill} />}
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.surf + (Platform.OS === 'ios' ? 'B8' : 'EE') }]} />
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {items.map(({ key, label, icon: Icon, available }) => <Pressable key={key} accessibilityRole="tab"
        accessibilityLabel={label} accessibilityState={{ selected: key === active }}
        accessibilityHint={available ? undefined : 'Disponible próximamente'}
        onPress={() => {
          useAppStore.getState().setTabBarCollapsed(false);
          if (!available) { Alert.alert(label, key === 'setlists' ? 'Disponible en la próxima etapa.' : 'El escáner estará disponible en una próxima etapa.'); return; }
          const route = state.routes.find((entry) => entry.name === key);
          if (route) {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!event.defaultPrevented) navigateToTab(route.key);
          }
        }} style={{ flex: 1, alignItems: 'center', borderRadius: 999, paddingVertical: 7, backgroundColor: active === key ? theme.accsoft : 'transparent' }}>
        <Icon size={20} strokeWidth={1.8} color={active === key ? theme.acc : theme.mute} />
        {!collapsed && <Text numberOfLines={1} style={{ fontFamily: fonts.medium, fontSize: 10.5, marginTop: 3, color: active === key ? theme.acc : theme.mute }}>{label}</Text>}
      </Pressable>)}
    </View>
  </Animated.View>;
}
