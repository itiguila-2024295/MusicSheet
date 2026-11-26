import { SongTransferControls } from './SongTransferControls';
import { useCallback } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/state/app-store';
import { ThemeSelector } from './ThemeSelector';
import { NotationToggle } from '../viewer/NotationToggle';
import { VoiceModelControls } from './VoiceModelControls';
import { BackupControls } from './BackupControls';
import { GeminiSettings } from './GeminiSettings';
import Constants from 'expo-constants';

export function SettingsScreen() {
  const showBeats = useAppStore((state) => state.showBeats);
  useFocusEffect(useCallback(() => { useAppStore.getState().setTabBarCollapsed(false); }, []));
  return <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-bg">
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 140 }}>
      <Text accessibilityRole="header" className="mb-8 font-newsreader-semibold text-[24px] text-ink">Ajustes</Text>
      <Text className="mb-3 font-figtree-semibold text-[15px] text-ink">Paleta</Text>
      <ThemeSelector />
      <Text className="mb-3 mt-8 font-figtree-semibold text-[15px] text-ink">Notación musical</Text>
      <NotationToggle />
      <View className="mt-5 flex-row items-center justify-between gap-3"><Text className="flex-1 font-figtree text-ink">Mostrar tiempos de los acordes</Text><Switch accessibilityLabel="Mostrar tiempos de los acordes" value={showBeats} onValueChange={(value) => useAppStore.getState().setShowBeats(value)} /></View>
      <SongTransferControls /><GeminiSettings /><VoiceModelControls /><BackupControls />
      <Text className="mt-8 font-figtree text-[13px] leading-5 text-mute">Tu repertorio y tus preferencias se guardan en este dispositivo y están disponibles sin conexión.</Text>
      <Text className="mt-6 text-center font-figtree text-[12px] text-mute">Versión {Constants.expoConfig?.version ?? '—'}</Text>
    </ScrollView>
  </SafeAreaView>;
}
