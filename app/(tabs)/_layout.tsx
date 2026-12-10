import { useCallback, useState, type PropsWithChildren } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { FloatingTabBar } from '@/features/navigation/FloatingTabBar';
import { TabScene, type SceneBlurTarget } from '@/features/navigation/TabScene';
import { useTheme } from '@/theme/use-theme';

export default function TabLayout() {
  const [blurTarget, setBlurTarget] = useState<SceneBlurTarget>();
  const theme = useTheme();
  const renderScene = useCallback(({ children }: PropsWithChildren) => <TabScene onFocus={setBlurTarget}>{children}</TabScene>, []);
  return <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: theme.bg } }}
    screenLayout={renderScene}
    tabBar={(props) => <FloatingTabBar {...props} blurTarget={blurTarget} />}>
    <Tabs.Screen name="(library)" options={{ title: 'Canciones' }} />
    <Tabs.Screen name="setlists" options={{ title: 'Setlists' }} />
    <Tabs.Screen name="scanner" options={{ title: 'Escáner' }} /><Tabs.Screen name="settings" options={{ title: 'Ajustes' }} />
  </Tabs>;
}
