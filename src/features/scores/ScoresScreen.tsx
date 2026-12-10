import { useCallback, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { ActionButton } from '@/shared/components/ActionButton';
import { addScore, deleteScore, listScores, scoreFile, type Score } from '@/data/repositories/score-repository';
import { songRepository } from '@/data/repositories/sqlite-song-repository';
import { exportScoreSong } from '@/data/backup/score-transfer';
import { SCORE_FILE_LIMIT, SCORE_PACKAGE_LIMIT } from '@/data/validation/score-package-schema';
import { useTheme } from '@/theme/use-theme';
import { ScoreDocument } from './ScoreDocument';

export function ScoresScreen() {
  const { songId } = useLocalSearchParams<{ songId: string }>(); const router = useRouter(); const theme = useTheme();
  const isNew = songId === 'new'; const [documents, setDocuments] = useState<Score[]>([]); const [opened, setOpened] = useState<Score | null>(null);
  const [title, setTitle] = useState(''); const [artist, setArtist] = useState(''); const [scoreTitle, setScoreTitle] = useState(''); const [instrument, setInstrument] = useState('Trompeta');
  const [busy, setBusy] = useState(false); const lock = useRef(false); const [failed, setFailed] = useState(false);
  const reload = useCallback(async () => { if (!isNew) { try { setDocuments(await listScores(songId)); setFailed(false); } catch { setFailed(true); } } }, [isNew, songId]);
  useFocusEffect(useCallback(() => { void reload(); }, [reload]));
  const run = async (action: () => Promise<void>) => { if (lock.current) return; lock.current = true; setBusy(true); try { await action(); } catch { Alert.alert('Partituras', 'No se pudo completar la operación. Usa un PDF o imágenes JPG/PNG de hasta 15 MB por archivo y 40 MB en total.'); } finally { lock.current = false; setBusy(false); } };
  const attach = async () => {
    if (!scoreTitle.trim() || !instrument.trim() || (isNew && !title.trim())) { Alert.alert('Revisa los datos', 'Escribe el título y el instrumento de la partitura y el título de la canción.'); return; }
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'], multiple: true, copyToCacheDirectory: true });
    if (result.canceled) return;
    try {
      if (result.assets.length > 20) throw new Error('Too many pages');
      let total = 0;
      const inputs = [];
      for (const asset of result.assets) {
        const file = new File(asset.uri); total += file.size;
        if (file.size > SCORE_FILE_LIMIT || total > SCORE_PACKAGE_LIMIT) throw new Error('Files too large');
        const extension = asset.name.toLowerCase().split('.').pop();
        inputs.push({ bytes: await file.bytes(), mimeType: extension === 'pdf' ? 'application/pdf' : extension === 'png' ? 'image/png' : extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg' : asset.mimeType ?? '' });
      }
      const created = isNew ? await songRepository.create({ title, artist, chordPro: '', originalKey: { tonic: 'C', mode: 'major' } }) : null;
      try { addScore(created?.id ?? songId, { title: scoreTitle, instrument }, inputs); }
      catch (error) { if (created) await songRepository.delete(created.id); throw error; }
      if (created) router.replace({ pathname: '/scores/[songId]', params: { songId: created.id } });
      else { setScoreTitle(''); await reload(); }
    } finally { result.assets.forEach((asset) => { const file = new File(asset.uri); if (file.exists && file.uri.startsWith(Paths.cache.uri)) file.delete(); }); }
  };
  const shareSong = async () => { const song = await songRepository.get(songId); if (!song) throw new Error('Missing song'); if (!await Sharing.isAvailableAsync()) throw new Error('Sharing unavailable'); const file = await exportScoreSong(song); await Sharing.shareAsync(file.uri, { mimeType: 'application/zip', UTI: 'public.zip-archive' }); };
  if (opened) return <SafeAreaView className="flex-1 bg-bg"><ScoreDocument score={opened} onClose={() => setOpened(null)} /></SafeAreaView>;
  const field = (label: string, value: string, onChange: (text: string) => void, maxLength = 300) => <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={theme.mute} value={value} onChangeText={onChange} maxLength={maxLength} editable={!busy} className="rounded-xl border border-line bg-surf p-3 font-figtree text-ink" />;
  return <SafeAreaView className="flex-1 bg-bg"><ScrollView contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 100 }}>
    <ActionButton label="Volver" secondary disabled={busy} onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
    <Text className="font-newsreader-semibold text-2xl text-ink">{isNew ? 'Nueva canción con partitura' : 'Partituras'}</Text>
    {isNew && <>{field('Título de la canción', title, setTitle)}{field('Autor', artist, setArtist)}<Text className="text-mute">Podrás añadir el cifrado después desde Editar canción.</Text></>}
    {failed && <ActionButton label="Reintentar cargar partituras" onPress={() => { void reload(); }} />}
    {documents.map((score) => <View key={score.id} className="gap-2 rounded-xl border border-line bg-surf p-3">
      <Text className="font-newsreader-semibold text-xl text-ink">{score.title}</Text><Text className="text-mute">{score.instrument} · {score.pages[0]?.mimeType === 'application/pdf' ? 'PDF' : `${score.pages.length} imágenes`}</Text>
      <ActionButton label="Leer partitura" disabled={busy} onPress={() => setOpened(score)} />
      <ActionButton label="Compartir archivos de esta partitura" secondary disabled={busy} onPress={() => { void run(async () => { for (const page of score.pages) await Sharing.shareAsync(scoreFile(page.fileName).uri, { mimeType: page.mimeType }); }); }} />
      <ActionButton label="Eliminar partitura" secondary disabled={busy} onPress={() => Alert.alert('¿Eliminar partitura?', 'La canción y sus demás partituras se conservarán.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: () => { void run(async () => { await deleteScore(score); await reload(); }); } }])} />
    </View>)}
    <Text className="font-figtree-semibold text-ink">Agregar partitura</Text>
    {field('Nombre de la partitura', scoreTitle, setScoreTitle)}{field('Instrumento (por ejemplo, Trompeta en Si♭)', instrument, setInstrument, 100)}
    <Text className="font-figtree text-mute">Selecciona un PDF o hasta 20 imágenes JPG/PNG en orden de página. Solo lectura; la tonalidad del cifrado no modifica la partitura.</Text>
    <ActionButton label={busy ? 'Procesando…' : 'Seleccionar y guardar partitura'} disabled={busy} onPress={() => { void run(attach); }} />
    {!isNew && <><ActionButton label="Compartir canción completa (ZIP)" secondary disabled={busy} onPress={() => { void run(shareSong); }} /><ActionButton label="Abrir cifrado / añadir acordes" secondary disabled={busy} onPress={() => router.push({ pathname: '/editor/[songId]', params: { songId } })} /></>}
  </ScrollView></SafeAreaView>;
}
