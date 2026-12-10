import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { usePreventRemove, useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CircleHelp, PanelBottom, SlidersHorizontal } from 'lucide-react-native';
import { setlistRepository } from '@/data/repositories/sqlite-setlist-repository';
import { nativePedalAvailable, subscribeToPedal } from '@/data/stage/pedal-input-adapter';
import { parseChordPro } from '@/domain/music/chordpro-parser';
import { transposeSong } from '@/domain/music/transpose';
import { formatKey } from '@/domain/music/notation';
import { songMetadataLabel, splitSongMetadata } from '@/domain/music/song-metadata';
import { pageDestination } from '@/domain/setlists/pedal';
import { useAppStore } from '@/state/app-store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { stageTokens } from '@/theme/stage-tokens';
import { ChordLine } from '../viewer/ChordLine';
import { StageNavigationBar } from './StageNavigationBar';
import { StageReadingControls } from './StageReadingControls';
import { saveLiveSession } from '@/data/repositories/save-live-session';
import { useStageLifecycle } from './use-stage-lifecycle';

export function StageScreen() {
  const { setlistId } = useLocalSearchParams<{ setlistId: string }>();
  const focused = useIsFocused();
  const [error, setError] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    useAppStore.getState().setAutoScrollEnabled(false);
    if (useAppStore.getState().session?.setlistId !== setlistId) {
      void Promise.all([setlistRepository.get(setlistId), setlistRepository.getEntries(setlistId)]).then(([list, entries]) => {
        if (!active) return;
        if (!list || !entries[0]) { setError(true); return; }
        useAppStore.getState().startSession(list.id, list.name, entries, entries[0].item.id);
      }).catch(() => { if (active) setError(true); });
    }
    return () => { active = false; useAppStore.getState().endSession(); };
  }, [setlistId]));
  return <ThemeProvider override={stageTokens}>{focused && <StageContent error={error} />}</ThemeProvider>;
}

function StageContent({ error }: { error: boolean }) {
  const session = useAppStore((state) => state.session);
  const liveKeys = useAppStore((state) => state.sessionKeys);
  const zoom = useAppStore((state) => state.stageZoom);
  const dirty = useAppStore((state) => state.sessionDirty);
  const notation = useAppStore((state) => state.notation);
  const router = useRouter();
  const { orientationFailed } = useStageLifecycle();
  const [pedalFailed, setPedalFailed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const controlsVisible = useAppStore((state) => state.stageControlsVisible);
  const dockVisible = useAppStore((state) => state.stageDockVisible);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const page = useRef({ itemId: '', offset: 0, height: 0, content: 0 });
  const index = session?.entries.findIndex((entry) => entry.item.id === session.activeItemId) ?? -1;
  const entry = session?.entries[index];
  const next = session?.entries[index + 1];
  const soundingKey = entry ? liveKeys[entry.item.id] ?? entry.item.soundingKey ?? entry.song.originalKey : undefined;
  const display = useMemo(() => entry ? transposeSong(parseChordPro(entry.song.chordPro).lines, {
    originalKey: entry.song.originalKey, soundingKey: soundingKey ?? entry.song.originalKey,
    capoOffset: entry.item.capoOffset, notation,
  }) : { lines: [], preservedChords: [] }, [entry, notation, soundingKey]);
  const presentation = useMemo(() => splitSongMetadata(display.lines), [display.lines]);
  const metadata = songMetadataLabel(presentation.metadata);
  useFocusEffect(useCallback(() => {
    const subscription = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => subscription.remove();
  }, []));
  useFocusEffect(useCallback(() => {
    if (!foreground) return;
    return subscribeToPedal((action) => {
      const state = useAppStore.getState();
      if (action === 'next') { state.nextSong(); return; }
      if (action === 'previous') { state.previousSong(); return; }
      const cursor = page.current;
      const destination = pageDestination(cursor.offset, cursor.height, cursor.content, action === 'page-down' ? 1 : -1);
      if (destination.type === 'song') {
        if (destination.direction === 1) state.nextSong(); else state.previousSong();
      } else if (destination.type === 'scroll') {
        cursor.offset = destination.offset;
        scrollRef.current?.scrollTo({ y: cursor.offset, animated: true });
      }
    }, () => setPedalFailed(true));
  }, [foreground]));
  usePreventRemove(dirty && !leaving, ({ repeat }) => {
    Alert.alert('Cambios de la sesión', 'Añadiste canciones imprevistas. Puedes guardar el orden como un nuevo setlist.', [
      { text: 'Seguir cantando', style: 'cancel' },
      { text: 'Salir sin guardar', onPress: () => { setLeaving(true); repeat(); } },
      { text: 'Guardar y salir', onPress: () => { try { const value = useAppStore.getState().session; if (value) saveLiveSession(value); setLeaving(true); repeat(); } catch { Alert.alert('No se pudo guardar', 'La sesión sigue abierta. Inténtalo de nuevo.'); } } },
    ]);
  });
  const exit = () => router.canGoBack() ? router.back() : router.replace('/setlists');
  const showHelp = () => Alert.alert('Ayuda del escenario',
    'Usa las flechas inferiores para cambiar de canción y + para añadir una imprevista. Puedes minimizar la barra y recuperarla con el icono de panel superior. El botón de ajustes muestra el tono y el tamaño.\n\n' +
    (nativePedalAvailable ? 'Pedal: ↑↓ o Page Up/Down para avanzar por páginas; ←→ o controles multimedia para cambiar de canción.' : 'El pedal requiere una compilación compatible. Puedes navegar con los botones.'), [{ text: 'Entendido' }]);
  return <SafeAreaView className="flex-1 bg-bg">
    <View className="flex-row items-center justify-between gap-1 px-[14px] pb-1 pt-2">
      <Text numberOfLines={1} className="min-w-0 flex-1 font-figtree text-[12px] text-mute">Setlist · {session?.name ?? 'Preparando…'}</Text>
      <Text className="font-figtree text-[12px] text-mute">{entry && session ? `${index + 1} de ${session.entries.length}` : ''}</Text>
      {entry && <Pressable accessibilityRole="button" accessibilityLabel={controlsVisible ? 'Ocultar tono y tamaño' : 'Mostrar tono y tamaño'}
        accessibilityState={{ expanded: controlsVisible }} onPress={() => useAppStore.getState().setStageControlsVisible(!controlsVisible)}
        className="min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-line bg-surf">
        <SlidersHorizontal size={20} color={stageTokens.acc} />
      </Pressable>}
      {entry && !dockVisible && <Pressable accessibilityRole="button" accessibilityLabel="Mostrar navegación" onPress={() => useAppStore.getState().setStageDockVisible(true)} className="h-11 w-11 items-center justify-center rounded-lg border border-line bg-surf"><PanelBottom size={20} color={stageTokens.acc} /></Pressable>}
      <Pressable accessibilityRole="button" accessibilityLabel="Ayuda del escenario" onPress={showHelp} className="h-11 w-11 items-center justify-center"><CircleHelp size={19} color={stageTokens.mute} /></Pressable>
      <Pressable accessibilityRole="button" onPress={exit} className="min-h-[44px] justify-center px-3"><Text className="font-figtree-medium text-[13px] text-ink">Salir</Text></Pressable>
    </View>
    {(pedalFailed || orientationFailed) && <Text accessibilityRole="alert" className="px-[18px] pb-1 font-figtree text-[12px] text-acc">{pedalFailed ? 'No se pudo activar el pedal. Usa los botones. ' : ''}{orientationFailed ? 'No se pudo bloquear la orientación.' : ''}</Text>}
    {!error && controlsVisible && <StageReadingControls />}
    {error ? <View className="flex-1 items-center justify-center p-6"><Text className="font-figtree text-ink">No hay canciones disponibles en este setlist.</Text></View> :
      <ScrollView className="flex-1" key={entry?.item.id ?? 'loading'} ref={scrollRef} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 }}
        onLayout={(event) => {
          if (page.current.itemId !== entry?.item.id) { page.current.itemId = entry?.item.id ?? ''; page.current.offset = 0; }
          page.current.height = event.nativeEvent.layout.height;
        }} onContentSizeChange={(_, height) => { page.current.content = height; }}
        onScroll={(event) => { page.current.offset = event.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}>
        <Text accessibilityRole="header" className="mb-[14px] font-newsreader-semibold text-[26px] text-ink">{entry?.song.title ?? 'Cargando canción…'}</Text>
        {entry && <View className="mb-4 gap-1">
          <Text className="font-figtree text-[13px] text-mute">{[entry.song.artist, `Tono ${formatKey(soundingKey ?? entry.song.originalKey, notation)} · cejilla ${entry.item.capoOffset}`].filter(Boolean).join(' · ')}</Text>
          {!!metadata && <Text className="font-figtree text-[13px] text-mute">{metadata}</Text>}
        </View>}
        {entry && soundingKey && soundingKey.mode !== entry.song.originalKey.mode && <Text className="mb-3 font-figtree text-[13px] text-acc">Adaptación de modo. Revisa la melodía{display.preservedChords.length ? ` y los acordes ${display.preservedChords.join(', ')}` : ''}.</Text>}
        {presentation.lines.map((line, lineIndex) => <ChordLine key={lineIndex} line={line} isStageMode zoom={zoom} />)}
      </ScrollView>}
    {!error && entry && dockVisible && <StageNavigationBar canPrevious={index > 0} nextTitle={next?.song.title ?? null} />}
  </SafeAreaView>;
}
