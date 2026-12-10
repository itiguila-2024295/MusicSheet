import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { SongShareModal } from '../sharing/SongShareModal';
import { ActionButton } from '@/shared/components/ActionButton';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronDown, ChevronLeft, ChevronUp, Heart, SlidersHorizontal } from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { songRepository } from '@/data/repositories/sqlite-song-repository';
import { getShapeKey } from '@/domain/music/capo';
import { parseChordPro } from '@/domain/music/chordpro-parser';
import { formatKey } from '@/domain/music/notation';
import { transposeSong } from '@/domain/music/transpose';
import { songMetadataLabel, splitSongMetadata } from '@/domain/music/song-metadata';
import { ReadingSizeControls } from '@/shared/components/ReadingSizeControls';
import { IconButton } from '@/shared/components/IconButton';
import { ScreenState } from '@/shared/components/ScreenState';
import { useAppStore } from '@/state/app-store';
import { useTheme } from '@/theme/use-theme';
import { useTabBarScroll } from '../navigation/use-tab-bar-scroll';
import { AutoScrollControls } from './AutoScrollControls';
import { CapoStepper } from './CapoStepper';
import { ChordLine } from './ChordLine';
import { NotationToggle } from './NotationToggle';
import { ModeToggle } from './ModeToggle';
import { PianoKeySelector } from './PianoKeySelector';
import { useAutoScroll } from './use-auto-scroll';
import { useViewerSong } from './use-viewer-song';
import { useNavigationProbe } from '../navigation/use-navigation-probe';

export function SongViewerScreen() {
  const params = useLocalSearchParams<{ songId: string }>();
  const id = typeof params.songId === 'string' ? params.songId : undefined;
  const { song, setSong, loading, failed, retry } = useViewerSong(id);
  const key = useAppStore((state) => state.soundingKey);
  const zoom = useAppStore((state) => state.viewerZoom);
  const capo = useAppStore((state) => state.capoOffset);
  const notation = useAppStore((state) => state.notation);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scroll = useAutoScroll(scrollRef);
  const onTabScroll = useTabBarScroll();
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [sharing, setSharing] = useState(false);
  const [savingFavorite, setSavingFavorite] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const onScreenLayout = useNavigationProbe('song', loading ? 'loading' : failed || !song || !key ? 'error' : 'ready');
  const parsed = useMemo(() => parseChordPro(song?.chordPro ?? ''), [song?.chordPro]);
  const display = useMemo(() => song && key ? transposeSong(parsed.lines, {
    originalKey: song.originalKey, soundingKey: key, capoOffset: capo, notation,
  }) : { lines: [], preservedChords: [] }, [parsed, song, key, capo, notation]);
  const presentation = useMemo(() => splitSongMetadata(display.lines), [display.lines]);
  const metadata = songMetadataLabel(presentation.metadata);
  if (loading) return <ScreenState onLayout={onScreenLayout} loading message="Abriendo canción…" />;
  if (failed) return <ScreenState onLayout={onScreenLayout} message="No se pudo abrir la canción." onRetry={retry} />;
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
  return <SafeAreaView onLayout={onScreenLayout} edges={['top', 'left', 'right']} className="flex-1 bg-bg">
    <View className="flex-row items-center justify-between gap-2 px-[18px] pb-2 pt-[18px]">
      <IconButton label="Volver" onPress={() => router.canGoBack() ? router.back() : router.replace('/')}><ChevronLeft size={20} color={theme.ink} strokeWidth={1.8} /></IconButton>
      <Text className="flex-1 text-center font-newsreader-semibold text-[18px] text-ink">Tono {formatKey(key, notation)}{capo ? ` · cejilla ${capo}` : ''}</Text>
      <IconButton label="Editar" onPress={() => router.push({ pathname: '/editor/[songId]', params: { songId: song.id } })}><SlidersHorizontal size={20} color={theme.ink} strokeWidth={1.8} /></IconButton>
    </View>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: controlsVisible }}
      accessibilityLabel={controlsVisible ? 'Ocultar controles de la canción' : 'Mostrar controles de la canción'}
      onPress={() => setControlsVisible((visible) => !visible)}
      className="mx-[18px] mb-2 min-h-[44px] flex-row items-center justify-end gap-[6px]">
      <Text className="font-figtree-medium text-[13px] text-acc">{controlsVisible ? 'Ocultar controles' : 'Mostrar controles'}</Text>
      {controlsVisible ? <ChevronUp size={18} color={theme.acc} strokeWidth={1.8} /> : <ChevronDown size={18} color={theme.acc} strokeWidth={1.8} />}
    </Pressable>
    {controlsVisible && <View className="mx-[18px] rounded-[16px] border border-line bg-surf p-[10px]">
      <PianoKeySelector />
      <ModeToggle />
      {(capo !== 0 || key.tonic !== song.originalKey.tonic || key.mode !== song.originalKey.mode) &&
        <Pressable accessibilityRole="button" onPress={() => useAppStore.getState().openSong(song)} className="mt-2 self-start py-1">
          <Text className="font-figtree-medium text-[12px] text-acc">Restaurar original</Text>
        </Pressable>}
      <View className="mt-[9px] flex-row flex-wrap items-center justify-between gap-[6px]"><NotationToggle /><CapoStepper /></View>
      <AutoScrollControls /><ReadingSizeControls mode="viewer" /><View className="mt-2"><ActionButton label="Compartir / Exportar" secondary onPress={() => { useAppStore.getState().setAutoScrollEnabled(false); setSharing(true); }} /></View>
    </View>}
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
      <View className="mb-3 gap-1">
        <Text className="font-figtree text-[12px] text-mute">{[song.artist, capo ? `Tocar en ${formatKey(getShapeKey(key, capo), notation)} con cejilla ${capo}` : `Tono original ${formatKey(song.originalKey, notation)}`].filter(Boolean).join(' · ')}</Text>
        {!!metadata && <Text className="font-figtree text-[12px] text-mute">{metadata}</Text>}
      </View>
      <View className="mb-3"><ActionButton label="Partituras por instrumento" secondary onPress={() => { useAppStore.getState().setAutoScrollEnabled(false); router.push({ pathname: '/scores/[songId]', params: { songId: song.id } }); }} /></View>
      {key.mode !== song.originalKey.mode && <View className="mb-3 rounded-[10px] bg-accsoft p-3" accessibilityLiveRegion="polite">
        <Text className="font-figtree text-[12px] leading-[18px] text-ink">Adaptación a {key.mode === 'minor' ? 'menor natural' : 'mayor'}. La melodía puede necesitar ajustes. La canción original se conserva.</Text>
        {display.preservedChords.length > 0 && <Text className="mt-1 font-figtree text-[12px] leading-[18px] text-mute">Estos acordes solo se transponen; revisa su armonía: {display.preservedChords.join(', ')}.</Text>}
      </View>}
      {presentation.lines.map((line, index) => <ChordLine key={index} line={line} zoom={zoom} />)}
    </ScrollView>
    {sharing && <SongShareModal songs={[song]} current={{ key, capo }} onClose={() => setSharing(false)} />}
  </SafeAreaView>;
}
