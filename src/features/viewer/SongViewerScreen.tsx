import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Heart, SlidersHorizontal } from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { songRepository } from '@/data/repositories/sqlite-song-repository';
import { getShapeKey } from '@/domain/music/capo';
import { parseChordPro } from '@/domain/music/chordpro-parser';
import { formatKey } from '@/domain/music/notation';
import { transposeLines } from '@/domain/music/transpose';
import { IconButton } from '@/shared/components/IconButton';
import { ScreenState } from '@/shared/components/ScreenState';
import { useAppStore } from '@/state/app-store';
import { useTheme } from '@/theme/use-theme';
import { useTabBarScroll } from '../navigation/use-tab-bar-scroll';
import { AutoScrollControls } from './AutoScrollControls';
import { CapoStepper } from './CapoStepper';
import { ChordLine } from './ChordLine';
import { NotationToggle } from './NotationToggle';
import { PianoKeySelector } from './PianoKeySelector';
import { useAutoScroll } from './use-auto-scroll';
import { useViewerSong } from './use-viewer-song';

export function SongViewerScreen() {
  const params = useLocalSearchParams<{ songId: string }>();
  const id = typeof params.songId === 'string' ? params.songId : undefined;
  const { song, setSong, loading, failed, retry } = useViewerSong(id);
  const key = useAppStore((state) => state.soundingKey);
  const capo = useAppStore((state) => state.capoOffset);
  const notation = useAppStore((state) => state.notation);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scroll = useAutoScroll(scrollRef);
  const onTabScroll = useTabBarScroll();
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [savingFavorite, setSavingFavorite] = useState(false);
  const parsed = useMemo(() => parseChordPro(song?.chordPro ?? ''), [song?.chordPro]);
  const lines = useMemo(() => song && key ? transposeLines(parsed.lines, {
    originalKey: song.originalKey, soundingKey: key, capoOffset: capo, notation,
  }) : [], [parsed, song, key, capo, notation]);
  if (loading) return <ScreenState loading message="Abriendo canción…" />;
  if (failed) return <ScreenState message="No se pudo abrir la canción." onRetry={retry} />;
  if (!song || !key) return <ScreenState message="Esta canción ya no está en tu repertorio." onRetry={() => router.replace('/')} />;

  const toggleFavorite = async () => {
    if (savingFavorite) return;
    setSavingFavorite(true);
    try {
      await songRepository.setFavorite(song.id, !song.isFavorite);
      setSong({ ...song, isFavorite: !song.isFavorite });
    } catch { Alert.alert('Favoritas', 'No se pudo guardar el cambio. Inténtalo otra vez.'); }
    finally { setSavingFavorite(false); }
  };
  return <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-bg">
    <View className="flex-row items-center justify-between gap-2 px-[18px] pb-2 pt-[18px]">
      <IconButton label="Volver" onPress={() => router.canGoBack() ? router.back() : router.replace('/')}><ChevronLeft size={20} color={theme.ink} strokeWidth={1.8} /></IconButton>
      <Text className="flex-1 text-center font-newsreader-semibold text-[18px] text-ink">Tono {formatKey(key, notation)}{capo ? ` · cejilla ${capo}` : ''}</Text>
      <IconButton label="Editar" onPress={() => Alert.alert('Editar canción', 'El editor estará disponible en la próxima etapa.')}><SlidersHorizontal size={20} color={theme.ink} strokeWidth={1.8} /></IconButton>
    </View>
    <View className="mx-[18px] rounded-[16px] border border-line bg-surf p-[10px]">
      <PianoKeySelector />
      <View className="mt-[9px] flex-row flex-wrap items-center justify-between gap-[6px]"><NotationToggle /><CapoStepper /></View>
      <AutoScrollControls />
    </View>
    <ScrollView ref={scrollRef} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: 14, paddingHorizontal: 18, paddingBottom: 110 + insets.bottom }}
      onLayout={(event) => scroll.setViewportHeight(event.nativeEvent.layout.height)}
      onContentSizeChange={(_, height) => scroll.setContentHeight(height)}
      onScrollBeginDrag={() => useAppStore.getState().setAutoScrollEnabled(false)}
      onScroll={(event) => { scroll.setPosition(event.nativeEvent.contentOffset.y); onTabScroll(event); }}>
      <View className="mb-[2px] flex-row items-center justify-between gap-3">
        <Text accessibilityRole="header" className="flex-1 font-newsreader-semibold text-[21px] text-ink">{song.title}</Text>
        <IconButton label={song.isFavorite ? 'Quitar de favoritas' : 'Añadir a favoritas'} selected={song.isFavorite} onPress={() => { void toggleFavorite(); }}>
          <Heart size={18} color={theme.acc} fill={song.isFavorite ? theme.acc : 'transparent'} strokeWidth={1.8} />
        </IconButton>
      </View>
      <Text className="mb-3 font-figtree text-[12px] text-mute">{song.artist} · {capo ? `Tocar en ${formatKey(getShapeKey(key, capo), notation)} con cejilla ${capo}` : `Tono original ${formatKey(song.originalKey, notation)}`}</Text>
      {lines.map((line, index) => <ChordLine key={index} line={line} />)}
    </ScrollView>
  </SafeAreaView>;
}
