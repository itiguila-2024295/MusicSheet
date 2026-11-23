import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Pressable, Text, View, useAnimatedValue } from 'react-native';
import { Mic } from 'lucide-react-native';
import { create } from 'zustand';
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from 'expo-audio';
import { startVoiceListener } from '@/data/voice/whisper-listener';
import { buildLyricIndex, createConfirmationGate, matchLyrics, transitionReady, type VoiceTransition } from '@/domain/voice/lyric-matcher';
import { extractLyrics } from '@/domain/music/chordpro-parser';
import { useAppStore } from '@/state/app-store';

interface VoiceState { phase: 'off' | 'starting' | 'listening'; pending: VoiceTransition | null; blocked: string | null }
const useVoiceState = create<VoiceState>(() => ({ phase: 'off', pending: null, blocked: null }));
export function cancelVoiceTransition() {
  const pending = useVoiceState.getState().pending;
  useVoiceState.setState({ pending: null, ...(pending ? { blocked: pending.targetId } : {}) });
}

export function VoiceDock() {
  const session = useAppStore((state) => state.session);
  const { phase, pending } = useVoiceState();
  const [error, setError] = useState('');
  const [seconds, setSeconds] = useState(3);
  const abort = useRef<AbortController | null>(null);
  const permissionBusy = useRef(false);
  const mounted = useRef(false);
  const confirmation = useRef(createConfirmationGate());
  const activeSince = useRef(0);
  const activeId = session?.activeItemId;
  const lyricIndex = useMemo(() => buildLyricIndex(session?.entries.map((entry) => ({ id: entry.item.id, lyrics: extractLyrics(entry.song.chordPro) })) ?? []), [session?.entries]);
  const latestIndex = useRef(lyricIndex);
  useEffect(() => { latestIndex.current = lyricIndex; }, [lyricIndex]);
  const opacity = useAnimatedValue(1);
  useEffect(() => {
    if (phase !== 'listening') { opacity.setValue(1); return; }
    const animation = Animated.loop(Animated.sequence([Animated.timing(opacity, { toValue: 0.35, duration: 750, useNativeDriver: true }), Animated.timing(opacity, { toValue: 1, duration: 750, useNativeDriver: true })]));
    animation.start(); return () => animation.stop();
  }, [phase, opacity]);
  const stop = () => {
    abort.current?.abort(); abort.current = null;
    useVoiceState.setState({ phase: 'off', pending: null, blocked: null });
    confirmation.current.reset();
  };
  useEffect(() => {
    mounted.current = true;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state !== 'active' && useVoiceState.getState().phase === 'listening') stop();
    });
    return () => { mounted.current = false; subscription.remove(); stop(); };
  }, []);
  useEffect(() => {
    activeSince.current = performance.now(); confirmation.current.reset();
    useVoiceState.setState({ pending: null, blocked: null });
  }, [activeId]);
  useEffect(() => {
    if (!pending) return;
    const interval = setInterval(() => {
      if (AppState.currentState !== 'active') { cancelVoiceTransition(); return; }
      const voice = useVoiceState.getState();
      const current = useAppStore.getState().session;
      const index = current?.entries.findIndex((entry) => entry.item.id === current.activeItemId) ?? -1;
      const next = current?.entries[index + 1];
      if (voice.pending !== pending || voice.phase !== 'listening') return;
      if (!next || next.item.id !== pending.targetId) { cancelVoiceTransition(); return; }
      setSeconds(Math.max(1, Math.ceil((pending.deadline - performance.now()) / 1000)));
      if (transitionReady(pending, performance.now(), next.item.id)) {
        useVoiceState.setState({ pending: null });
        confirmation.current.reset();
        useAppStore.getState().nextSong();
      }
    }, 100);
    return () => clearInterval(interval);
  }, [pending]);
  const start = async () => {
    if (abort.current || permissionBusy.current) return;
    if (!session?.entries.length) { setError('Añade canciones al setlist antes de activar la escucha.'); return; }
    if ((session?.entries.length ?? 0) > 200) { setError('La escucha admite setlists de hasta 200 canciones.'); return; }
    permissionBusy.current = true;
    try {
      const existing = await getRecordingPermissionsAsync();
      const permission = existing.granted ? existing : await requestRecordingPermissionsAsync();
      if (!mounted.current) return;
      if (!permission.granted) { setError('Activa el permiso de micrófono en los ajustes del dispositivo.'); return; }
    } catch { if (mounted.current) setError('No se pudo solicitar el permiso de micrófono.'); return; }
    finally { permissionBusy.current = false; }
    if (!mounted.current || AppState.currentState !== 'active') return;
    const controller = new AbortController(); abort.current = controller;
    setError(''); useVoiceState.setState({ phase: 'starting', blocked: null });
    try {
      await startVoiceListener(controller.signal, (text, capturedAt) => {
        if (controller.signal.aborted || capturedAt < activeSince.current || AppState.currentState !== 'active') return;
        const voice = useVoiceState.getState();
        if (voice.pending || voice.phase !== 'listening') return;
        const current = useAppStore.getState().session;
        const index = current?.entries.findIndex((entry) => entry.item.id === current.activeItemId) ?? -1;
        const nextId = current?.entries[index + 1]?.item.id;
        const match = matchLyrics(text, latestIndex.current);
        if (!match || match !== nextId || match === voice.blocked) { confirmation.current.reset(); return; }
        if (confirmation.current.observe(match, capturedAt)) { setSeconds(3); useVoiceState.setState({ pending: { targetId: match, deadline: performance.now() + 3000 } }); }
      }, () => { if (!controller.signal.aborted) { stop(); setError('La escucha se interrumpió. Puedes volver a activarla.'); } });
      if (!controller.signal.aborted) useVoiceState.setState({ phase: 'listening' });
    } catch (failure) {
      if (__DEV__) console.warn('Offline voice startup failed', failure);
      if (!controller.signal.aborted) { stop(); setError('No se pudo activar la voz. Descarga el modelo en Ajustes, habilita el micrófono y usa una compilación nativa actualizada.'); }
    }
  };
  return <View className="gap-2">
    <Pressable accessibilityRole="button" accessibilityLabel={phase === 'off' ? 'Activar escucha sin conexión' : 'Detener escucha'} onPress={() => { if (phase === 'off') { void start(); } else stop(); }} className="min-h-[44px] flex-row items-center gap-3">
      <Animated.View style={{ opacity }}><Mic size={22} color={phase === 'listening' ? '#D8C9A3' : '#8C877C'} /></Animated.View>
      <Text className="flex-1 font-figtree-medium text-[14px] text-ink">{phase === 'off' ? 'Activar escucha sin conexión' : phase === 'starting' ? 'Preparando escucha…' : 'Escuchando el setlist'}</Text>
    </Pressable>
    {!!error && <Text className="font-figtree text-[12px] text-mute">{error}</Text>}
    {pending && <View accessibilityLiveRegion="polite" className="gap-2">
      <Text className="font-figtree-semibold text-[16px] text-acc">Cambiando en {seconds}…</Text>
      <View className="h-[3px] bg-line"><View className="h-full bg-acc" style={{ width: `${(3 - seconds) / 3 * 100}%` }} /></View>
      <Pressable accessibilityRole="button" onPress={cancelVoiceTransition} className="min-h-[48px] items-center justify-center rounded-xl border border-line"><Text className="font-figtree-semibold text-ink">Cancelar cambio</Text></Pressable>
    </View>}
  </View>;
}
