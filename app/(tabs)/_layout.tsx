import { useState } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { FloatingTabBar } from '@/features/navigation/FloatingTabBar';
import { TabScene, type SceneBlurTarget } from '@/features/navigation/TabScene';

export default function TabLayout() {
  const [blurTarget, setBlurTarget] = useState<SceneBlurTarget>();
  return <Tabs screenOptions={{ headerShown: false }}
    screenLayout={({ children }) => <TabScene onFocus={setBlurTarget}>{children}</TabScene>}
    tabBar={(props) => <FloatingTabBar {...props} blurTarget={blurTarget} />}>
    <Tabs.Screen name="(library)" options={{ title: 'Canciones' }} />
    <Tabs.Screen name="setlists" options={{ title: 'Setlists' }} />
    <Tabs.Screen name="scanner" options={{ title: 'Escáner' }} /><Tabs.Screen name="settings" options={{ title: 'Ajustes' }} />
  </Tabs>;
}
