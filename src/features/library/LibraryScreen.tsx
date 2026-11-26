import { SongShareWorkflow } from '../sharing/SongShareWorkflow';
import { ActionButton } from '@/shared/components/ActionButton';
import { useEffect, useState } from 'react';
import { Animated, FlatList, Pressable, Text, View, useAnimatedValue } from 'react-native';
import { useRouter } from 'expo-router';
import { Camera, Plus } from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import type { LibraryFilter } from '@/domain/songs/types';
import { IconButton } from '@/shared/components/IconButton';
import { ScreenState } from '@/shared/components/ScreenState';
import { useAppStore } from '@/state/app-store';
import { useTheme } from '@/theme/use-theme';
import { useTabBarScroll } from '../navigation/use-tab-bar-scroll';
import { LibrarySearch } from './LibrarySearch';
import { LibraryFilters } from './LibraryFilters';
import { SongRow } from './SongRow';
import { useLibrary } from './use-library';

export function LibraryScreen() {
  const [selecting, setSelecting] = useState(false);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const { songs, loading, failed, retry } = useLibrary(text, filter);
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const onScroll = useTabBarScroll();
  const collapsed = useAppStore((state) => state.tabBarCollapsed);
  const reducedMotion = useReducedMotion();
  const fabBottom = useAnimatedValue(88);
  useEffect(() => {
    Animated.timing(fabBottom, { toValue: collapsed ? 70 : 88, duration: reducedMotion ? 0 : 300, useNativeDriver: false }).start();
  }, [collapsed, fabBottom, reducedMotion]);
  return <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-bg">
    <View className="flex-row items-center justify-between px-[18px] pb-2 pt-[18px]">
      <Text accessibilityRole="header" className="font-newsreader-semibold text-[24px] text-ink">Mis canciones</Text>
      <IconButton label="Escanear hoja" onPress={() => router.push('/scanner')}>
        <Camera size={20} strokeWidth={1.8} color={theme.ink} />
      </IconButton>
    </View>
    <LibrarySearch value={text} onChange={setText} />
    <LibraryFilters value={filter} onChange={setFilter} />
    <View className="mx-[18px] mb-2"><ActionButton label="Compartir / Exportar canciones" secondary onPress={() => setSelecting(true)} /></View>
    {loading ? <ScreenState loading message="Buscando canciones…" /> : failed ?
      <ScreenState message="No se pudo cargar el repertorio." onRetry={retry} /> :
      <FlatList data={songs} keyExtractor={(song) => song.id} onScroll={onScroll} scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 110 + insets.bottom, flexGrow: 1 }}
        ListEmptyComponent={<View className="flex-1 justify-center"><ScreenState message={text ? 'No encontramos canciones con esa búsqueda.' : filter === 'favorites' ? 'Aún no tienes canciones favoritas.' : filter === 'recent' ? 'Las canciones que abras aparecerán aquí.' : 'Tu repertorio está vacío.'} /></View>}
        renderItem={({ item }) => <SongRow song={item} onPress={() => router.push({ pathname: '/songs/[songId]', params: { songId: item.id } })} />} />}
    {selecting && <SongShareWorkflow onClose={() => setSelecting(false)} />}
    <Animated.View style={{ position: 'absolute', right: 18, bottom: Animated.add(fabBottom, insets.bottom) }}>
      <Pressable accessibilityRole="button" onPress={() => router.push('/editor/new')}
        className="flex-row items-center gap-2 rounded-[16px] bg-acc px-4 py-3">
        <Plus size={20} strokeWidth={1.8} color={theme.onacc} />
        <Text className="font-figtree-semibold text-[14px] text-onacc">Nueva canción</Text>
      </Pressable>
    </Animated.View>
  </SafeAreaView>;
}
