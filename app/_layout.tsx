import '../global.css';
import { useCallback, useState } from 'react';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader/600SemiBold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { DatabaseProvider } from '@/data/database/DatabaseProvider';
import { ScreenState } from '@/shared/components/ScreenState';
import { useTheme } from '@/theme/use-theme';
import { DialogHost } from '@/shared/components/AppDialog';
import { StartupIntro } from '@/features/startup/StartupIntro';
import type { InitializationState } from '@/features/startup/startup-policy';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useTheme();
  const [initialization, setInitialization] = useState<InitializationState>('loading');
  const [starting, setStarting] = useState(true);
  const finishStartup = useCallback(() => setStarting(false), []);
  const [loaded, error] = useFonts({ Newsreader_500Medium, Newsreader_600SemiBold, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold });
  return <SafeAreaProvider><KeyboardProvider preload={false}><ThemeProvider>
    {error ? <ScreenState message="No se pudieron cargar las fuentes. Vuelve a abrir la aplicación." /> :
      <DatabaseProvider onInitializationChange={setInitialization}>{loaded && <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
        <Stack.Screen name="stage/[setlistId]" options={{ contentStyle: { backgroundColor: '#000000' } }} />
      </Stack>}</DatabaseProvider>}
    {starting && <StartupIntro fontsReady={loaded || !!error} state={error ? 'error' : initialization} onFinish={finishStartup} />}
    <DialogHost />
  </ThemeProvider></KeyboardProvider></SafeAreaProvider>;
}
