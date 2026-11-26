import { useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { usePreventRemove, useFocusEffect, useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { setlistRepository } from '@/data/repositories/sqlite-setlist-repository';
import { nativePedalAvailable, subscribeToPedal } from '@/data/stage/pedal-input-adapter';
import { parseChordPro } from '@/domain/music/chordpro-parser';
import { transposeSong } from '@/domain/music/transpose';
import { formatKey } from '@/domain/music/notation';
import { pageDestination } from '@/domain/setlists/pedal';
import { useAppStore } from '@/state/app-store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { stageTokens } from '@/theme/stage-tokens';
import { ChordLine } from '../viewer/ChordLine';
import { VoiceDock, cancelVoiceTransition } from './VoiceDock';
import { StageOptions } from './StageOptions';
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
  const [controlsVisible, setControlsVisible] = useState(true);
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
  useFocusEffect(useCallback(() => {
    const subscription = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => subscription.remove();
  }, []));
  useFocusEffect(useCallback(() => {
    if (!foreground) return;
    return subscribeToPedal((action) => {
      cancelVoiceTransition();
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
  const button = (label: string, onPress: () => void, disabled = false) => <Pressable accessibilityRole="button" accessibilityState={{ disabled }}
    disabled={disabled} onPress={onPress} className={`min-h-[48px] flex-1 items-center justify-center rounded-xl border border-line px-3 py-2 ${disabled ? 'opacity-40' : 'bg-surf'}`}>
    <Text className="font-figtree-semibold text-[15px] text-ink">{label}</Text>
  </Pressable>;
  return <SafeAreaView className="flex-1 bg-bg">
    <View className="flex-row items-center justify-between gap-2 px-[18px] pb-1 pt-3">
      <Text className="flex-1 font-figtree text-[12px] text-mute">Setlist · {session?.name ?? 'Preparando…'}</Text>
      <Text className="font-figtree text-[12px] text-mute">{entry && session ? `${index + 1} de ${session.entries.length}` : ''}</Text>
      {entry && <Pressable accessibilityRole="button" accessibilityLabel={controlsVisible ? 'Ocultar tono y tamaño' : 'Mostrar tono y tamaño'}
        accessibilityState={{ expanded: controlsVisible }} onPress={() => setControlsVisible((value) => !value)}
        className="min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-line bg-surf">
        {controlsVisible ? <ChevronUp size={20} color={stageTokens.acc} /> : <ChevronDown size={20} color={stageTokens.acc} />}
      </Pressable>}
      <Pressable accessibilityRole="button" onPress={exit} className="min-h-[44px] justify-center px-3"><Text className="font-figtree-medium text-[13px] text-ink">Salir</Text></Pressable>
    </View>
    {!error && controlsVisible && <StageReadingControls />}
    {error ? <View className="flex-1 items-center justify-center p-6"><Text className="font-figtree text-ink">No hay canciones disponibles en este setlist.</Text></View> :
      <ScrollView key={entry?.item.id ?? 'loading'} ref={scrollRef} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 }}
        onLayout={(event) => {
          if (page.current.itemId !== entry?.item.id) { page.current.itemId = entry?.item.id ?? ''; page.current.offset = 0; }
          page.current.height = event.nativeEvent.layout.height;
        }} onContentSizeChange={(_, height) => { page.current.content = height; }}
        onScroll={(event) => { page.current.offset = event.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}>
        <Text accessibilityRole="header" className="mb-[14px] font-newsreader-semibold text-[26px] text-ink">{entry?.song.title ?? 'Cargando canción…'}</Text>
        {entry && <Text className="mb-4 font-figtree text-[13px] text-mute">Tono {formatKey(soundingKey ?? entry.song.originalKey, notation)} · cejilla {entry.item.capoOffset}</Text>}
        {entry && soundingKey && soundingKey.mode !== entry.song.originalKey.mode && <Text className="mb-3 font-figtree text-[13px] text-acc">Adaptación de modo. Revisa la melodía{display.preservedChords.length ? ` y los acordes ${display.preservedChords.join(', ')}` : ''}.</Text>}
        {display.lines.map((line, lineIndex) => <ChordLine key={lineIndex} line={line} isStageMode zoom={zoom} />)}
      </ScrollView>}
    <View className="mx-[14px] mb-[14px] gap-3 rounded-[18px] border border-line bg-surf px-[14px] py-3">
      <StageOptions /><VoiceDock />
      <Text className="font-figtree text-[13px] text-mute">{next ? 'Siguiente canción' : 'Fin del setlist'}</Text>
      <Text className="font-figtree-semibold text-[16px] text-ink">{next?.song.title ?? 'Has llegado a la última canción'}</Text>
      <View className="h-[3px] overflow-hidden rounded-sm bg-line"><View style={{ width: session ? `${(index + 1) / session.entries.length * 100}%` : '0%' }} className="h-full bg-acc" /></View>
      <View className="flex-row gap-2">
        {button('Anterior', () => { cancelVoiceTransition(); useAppStore.getState().previousSong(); }, index <= 0)}
        {button('Siguiente', () => { cancelVoiceTransition(); useAppStore.getState().nextSong(); }, !next)}
      </View>
      <Text className="font-figtree text-[11px] text-mute">{pedalFailed ? 'No se pudo activar el pedal. Usa los botones.' : nativePedalAvailable ? 'Pedal: ↑↓ / Page Up/Down para páginas; ←→ / multimedia para canciones.' : 'Pedal disponible en una compilación de desarrollo.'}{orientationFailed ? ' No se pudo bloquear la orientación.' : ''}</Text>
    </View>
  </SafeAreaView>;
}
