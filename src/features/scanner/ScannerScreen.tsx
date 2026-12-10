import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useRef, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useIsFocused, useRouter } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { processBatch } from '@/domain/scanner/queue';
import { readScannerKey, scanImage } from '@/data/scanner/gemini';
import { ActionButton } from '@/shared/components/ActionButton';
import { useScannerStore } from './scanner-store';

export function ScannerScreen() {
  const items = useScannerStore((state) => state.items);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  const [ready, setReady] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const locked = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const focused = useIsFocused();
  const router = useRouter();
  const action = async (work: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true; setBusy(true);
    try { await work(); } catch { Alert.alert('No se pudo completar', 'Revisa los permisos, la conexión o la clave e inténtalo de nuevo.'); }
    finally { locked.current = false; setBusy(false); }
  };
  const add = (photos: { uri: string; width: number; height: number }[]) => {
    const current = useScannerStore.getState().items;
    if (current.length + photos.length > 5) throw new Error('Batch limit');
    useScannerStore.setState({ items: [...current, ...photos.map((photo) => ({ ...photo, id: randomUUID(), status: 'pending' as const }))] });
  };
  const process = async () => {
    const credential = await readScannerKey();
    if (!credential) { Alert.alert('Falta la clave de Gemini', 'Configúrala en Ajustes → Escáner e inteligencia artificial para procesar las fotos.', [{ text: 'Cancelar' }, { text: 'Ir a Ajustes', onPress: () => router.push('/settings') }]); return; }
    const abort = new AbortController(); controller.current = abort;
    await processBatch(useScannerStore.getState().items.filter((item) => item.status === 'pending' || item.status === 'error'), async (item) => {
      if (abort.signal.aborted) return;
      const update = useScannerStore.getState().update;
      update(item.id, { status: 'processing', error: undefined, warnings: undefined });
      const timeout = setTimeout(() => abort.abort(), 120000);
      try { const draft = await scanImage(item.uri, item.width, item.height, credential, abort.signal); update(item.id, { status: 'review', draft, warnings: draft.warnings }); }
      catch (error) { update(item.id, { status: 'error', error: abort.signal.aborted ? 'Procesamiento cancelado o tiempo agotado.' : error instanceof Error && !error.message.includes('JSON') && !(error instanceof SyntaxError) && error.name !== 'ZodError' ? error.message : 'Respuesta no válida. Reintenta.' }); }
      finally { clearTimeout(timeout); }
    });
    controller.current = null;
  };
  const review = items.find((item) => item.status === 'review');
  const labels = { pending: 'Pendiente', processing: 'Procesando…', review: 'Por revisar', saved: 'Guardada', discarded: 'Descartada', error: 'Error' };
  return <SafeAreaView className="flex-1 bg-bg"><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingBottom: 160 }}>
    <Text className="mb-4 font-newsreader-semibold text-[32px] text-ink">Escanear canciones</Text>
    <Text className="mb-5 font-figtree text-mute">Hasta 5 fotos por lote. Al procesar se enviarán a Gemini; necesitas conexión. Revisa siempre la letra, los acordes y el tono antes de guardar.</Text>
    <ActionButton label={`Elegir fotos (${items.length}/5)`} disabled={busy || items.length >= 5} onPress={() => { void action(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 5 - items.length });
      if (!result.canceled) add(result.assets);
    }); }} />
    <View className="mt-3"><ActionButton label="Elegir una foto y recortar" secondary disabled={busy || items.length >= 5} onPress={() => { void action(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 1 });
      if (!result.canceled) add(result.assets);
    }); }} /></View>
    <View className="my-3"><ActionButton label="Tomar foto" secondary disabled={busy || items.length >= 5} onPress={() => { void action(async () => { if (permission?.granted || (await requestPermission()).granted) { setReady(false); setCamera(true); } else Alert.alert('Permiso de cámara', 'Activa el permiso de cámara en los ajustes del dispositivo.'); }); }} /></View>
    <ActionButton label="Procesar / reintentar" disabled={busy || !items.some((item) => ['pending', 'error'].includes(item.status))} onPress={() => { void action(process); }} />
    {busy && <ActionButton label="Cancelar procesamiento" secondary onPress={() => controller.current?.abort()} />}
    {items.map((item, index) => <View key={item.id} className="mt-4 rounded-xl border border-line bg-surf p-3">
      <Image source={{ uri: item.uri }} style={{ width: 80, height: 100 }} accessibilityLabel={`Foto ${index + 1}`} />
      <Text className="my-2 font-figtree text-ink">Foto {index + 1} · {labels[item.status]}</Text>
      {item.error && <Text className="font-figtree text-mute">{item.error}</Text>}
      {item.warnings?.map((warning, warningIndex) => <Text key={warningIndex} className="font-figtree text-acc">Revisar: {warning}</Text>)}
      {item === review && !busy && <ActionButton label="Revisar en el editor" onPress={() => router.push({ pathname: '/editor/new', params: { scanId: item.id } })} />}
      {!busy && item.status !== 'saved' && <ActionButton label="Descartar" secondary onPress={() => useScannerStore.getState().update(item.id, { status: 'discarded', draft: undefined })} />}
    </View>)}
    <View className="mt-5"><ActionButton label="Vaciar lote" secondary disabled={busy || !items.length} onPress={() => Alert.alert('Vaciar lote', 'Se descartarán las fotos y los borradores sin guardar.', [{ text: 'Cancelar' }, { text: 'Vaciar', style: 'destructive', onPress: () => useScannerStore.setState({ items: [] }) }])} /></View>
  </ScrollView><Modal visible={camera && focused} onRequestClose={() => setCamera(false)}>
    <SafeAreaView className="flex-1 bg-bg">{camera && focused && <CameraView ref={cameraRef} style={{ flex: 1 }} onCameraReady={() => setReady(true)} />}
      <ActionButton label="Capturar foto" disabled={!ready || busy} onPress={() => { void action(async () => { const photo = await cameraRef.current?.takePictureAsync({ quality: 1 }); if (photo) { add([photo]); setCamera(false); } }); }} />
      <ActionButton label="Volver" secondary onPress={() => setCamera(false)} />
    </SafeAreaView></Modal></SafeAreaView>;
}
