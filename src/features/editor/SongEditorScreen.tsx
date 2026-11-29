import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useScannerStore } from '@/features/scanner/scanner-store';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, usePreventRemove, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { songRepository } from '@/data/repositories/sqlite-song-repository';
import { songDraftSchema } from '@/data/validation/song-schema';
import { parseChordPro } from '@/domain/music/chordpro-parser';
import type { Song, SongDraft } from '@/domain/songs/types';
import { ScreenState } from '@/shared/components/ScreenState';
import { ActionButton } from '@/shared/components/ActionButton';
import { KeySettings } from '@/shared/components/KeySettings';
import { useTheme } from '@/theme/use-theme';
import { TactileLyricsEditor } from './TactileLyricsEditor';
import { ScanPhotoReference } from '../scanner/ScanPhotoReference';

export function SongEditorScreen() {
  const { songId, scanId } = useLocalSearchParams<{ songId?: string; scanId?: string }>();
  const [song, setSong] = useState<Song | null>(null);
  const [ready, setReady] = useState(!songId);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!songId) return;
    let active = true;
    void songRepository.get(songId).then((value) => {
      if (active) { setSong(value); setFailed(!value); setReady(true); }
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [songId]);
  if (failed) return <ScreenState message="No se pudo abrir la canción para editarla." />;
  if (!ready) return <ScreenState loading message="Abriendo editor…" />;
  return <EditorForm key={song?.id ?? scanId ?? 'new'} song={song} scanId={scanId} />;
}

function EditorForm({ song, scanId }: { song: Song | null; scanId: string | undefined }) {
 const scanned = useScannerStore((state) => state.items.find((item) => item.id === scanId));
  const initial: SongDraft = song ?? scanned?.draft ?? { title: '', artist: '', chordPro: '', originalKey: { tonic: 'C', mode: 'major' } };
  const [draft, setDraft] = useState<SongDraft>(initial);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const [discarded, setDiscarded] = useState(false);
  const [tactile, setTactile] = useState(true);
  const [composingLyrics, setComposingLyrics] = useState(!initial.chordPro.trim());
  const [dragging, setDragging] = useState(false);
  const router = useRouter();
  const theme = useTheme();
  const dirty = draft.title !== initial.title || draft.artist !== initial.artist || draft.chordPro !== initial.chordPro || draft.originalKey.tonic !== initial.originalKey.tonic || draft.originalKey.mode !== initial.originalKey.mode;
  const disablePrevention = usePreventRemove(dirty && !discarded, ({ repeat }) => {
    if (saveLock.current) return;
    Alert.alert('Cambios sin guardar', '¿Quieres salir sin guardar la canción?', [
      { text: 'Seguir editando', style: 'cancel' },
      { text: 'Salir sin guardar', style: 'destructive', onPress: () => { setDiscarded(true); repeat(); } },
    ]);
  });
  const save = async () => {
    if (saveLock.current) return;
    if (scanId && useScannerStore.getState().items.find((item) => item.status === 'review')?.id !== scanId) {
      Alert.alert('Borrador no disponible', 'Regresa al escáner para revisar la siguiente foto.');
      return;
    }
    const validated = songDraftSchema.safeParse(draft);
    if (!validated.success) { Alert.alert('Revisa la canción', 'Escribe un título y revisa los campos de la canción.'); return; }
    const issue = parseChordPro(draft.chordPro).issues[0];
    if (issue) { Alert.alert('Revisa los acordes', `Hay un acorde o instrucción no reconocida en la línea ${issue.line}. Corrígelo antes de guardar.`); return; }
    saveLock.current = true;
    setSaving(true);
    try {
      const saved = song ? await songRepository.update(song.id, validated.data) : await songRepository.create(validated.data);
      if (scanId) useScannerStore.getState().update(scanId, { status: 'saved' });
      setDiscarded(true);
      disablePrevention();
      if ((song || scanId) && router.canGoBack()) router.back();
      else router.replace({ pathname: '/songs/[songId]', params: { songId: saved.id } });
    } catch { Alert.alert('No se pudo guardar', 'Tus cambios siguen en el editor. Inténtalo de nuevo.'); saveLock.current = false; setSaving(false); }
  };
  const deleteSong = () => {
    if (!song || saveLock.current) return;
    Alert.alert('Eliminar canción', 'También se quitará de los setlists donde aparece. Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => {
        saveLock.current = true; setSaving(true);
        void songRepository.delete(song.id).then(() => {
          setDiscarded(true); disablePrevention(); router.replace('/');
        }).catch(() => { saveLock.current = false; setSaving(false); Alert.alert('No se pudo eliminar', 'La canción sigue en tu biblioteca. Inténtalo de nuevo.'); });
      } },
    ]);
  };
  return <SafeAreaView className="flex-1 bg-bg"><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View className="flex-row items-center justify-between gap-3 px-[18px] py-3">
      <ActionButton label="Volver" secondary disabled={saving} onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
      <Text className="flex-1 font-newsreader-semibold text-[22px] text-ink">{song ? 'Editar canción' : 'Nueva canción'}</Text>
      <ActionButton label={saving ? 'Guardando…' : 'Guardar'} disabled={saving} onPress={() => { void save(); }} />
    </View>
    <ScrollView scrollEnabled={!dragging} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingBottom: 50 }}>
      {scanned && <ScanPhotoReference uri={scanned.uri} width={scanned.width} height={scanned.height} />}
      {scanned?.warnings?.map((warning, index) => <Text key={index} className="mb-2 font-figtree text-acc">Revisar: {warning}</Text>)}
      <Text className="mb-2 font-figtree-medium text-ink">Título</Text>
      <TextInput accessibilityLabel="Título" value={draft.title} maxLength={300} placeholder="Nombre de la canción" placeholderTextColor={theme.mute}
        editable={!saving} onChangeText={(title) => setDraft((value) => ({ ...value, title }))} className="mb-4 rounded-xl border border-line bg-surf p-3 font-figtree text-ink" />
      <Text className="mb-2 font-figtree-medium text-ink">Autor o artista</Text>
      <TextInput accessibilityLabel="Autor o artista" value={draft.artist} maxLength={300} placeholder="Autor o artista" placeholderTextColor={theme.mute}
        editable={!saving} onChangeText={(artist) => setDraft((value) => ({ ...value, artist }))} className="mb-4 rounded-xl border border-line bg-surf p-3 font-figtree text-ink" />
      <Text className="mb-2 font-figtree-medium text-ink">Tono original de los acordes escritos</Text>
      <KeySettings value={draft.originalKey} onChange={(originalKey) => { if (!saving) setDraft((value) => ({ ...value, originalKey })); }} />
      <Text className="mb-2 mt-5 font-figtree-medium text-ink">Letra y acordes</Text>
      <View className="mb-3"><ActionButton label={tactile ? 'Editar texto avanzado' : 'Volver a edición táctil'} secondary disabled={saving} onPress={() => {
        if (!tactile && draft.chordPro.trim()) setComposingLyrics(false);
        setTactile((value) => !value);
      }} /></View>
      {tactile && composingLyrics ? <View className="gap-3">
        <TextInput accessibilityLabel="Escribir o pegar letra" multiline textAlignVertical="top" maxLength={500000} value={draft.chordPro} editable={!saving}
          placeholder="Escribe o pega la letra. Después podrás colocar los acordes tocándola." placeholderTextColor={theme.mute}
          onChangeText={(chordPro) => setDraft((value) => ({ ...value, chordPro: chordPro.replace(/\r\n?/g, '\n') }))}
          className="min-h-[240px] rounded-xl border border-line bg-surf p-3 font-figtree text-[16px] leading-6 text-ink" />
        <ActionButton label="Colocar acordes en esta letra" disabled={!draft.chordPro.trim()} onPress={() => setComposingLyrics(false)} />
      </View> : tactile ? <TactileLyricsEditor source={draft.chordPro} onDraggingChange={setDragging} onChange={(chordPro) => { if (!saving) setDraft((value) => ({ ...value, chordPro })); }} /> :
        <TextInput accessibilityLabel="Letra y acordes ChordPro" multiline textAlignVertical="top" maxLength={500000} value={draft.chordPro}
          editable={!saving} placeholder={'Pega la letra aquí.\nTambién puedes escribir [G]antes de una palabra.'} placeholderTextColor={theme.mute}
          onChangeText={(source) => setDraft((value) => ({ ...value, chordPro: source.replace(/\r\n?/g, '\n') }))}
          className="min-h-[240px] rounded-xl border border-line bg-surf p-3 font-figtree text-[16px] leading-6 text-ink" />}
      {song && <View className="mt-8"><ActionButton label="Eliminar canción" secondary disabled={saving} onPress={deleteSong} /></View>}
    </ScrollView>
  </KeyboardAvoidingView></SafeAreaView>;
}
