import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { setlistRepository } from '@/data/repositories/sqlite-setlist-repository';
import type { SessionEntry, Setlist } from '@/domain/setlists/types';
import { formatKey } from '@/domain/music/notation';
import { ActionButton } from '@/shared/components/ActionButton';
import { ScreenState } from '@/shared/components/ScreenState';
import { useAppStore } from '@/state/app-store';
import { SongPicker } from './SongPicker';
import { ItemSettings } from './ItemSettings';
import { useNavigationProbe } from '../navigation/use-navigation-probe';

export function SetlistDetailScreen() {
  const { setlistId } = useLocalSearchParams<{ setlistId: string }>();
  const [list, setList] = useState<Setlist | null>(null);
  const [entries, setEntries] = useState<readonly SessionEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editing, setEditing] = useState<SessionEntry | null>(null);
  const [name, setName] = useState('');
  const onScreenLayout = useNavigationProbe('setlist', loading ? 'loading' : failed || !list ? 'error' : 'ready');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const request = useMemo(() => ({ id: setlistId }), [setlistId]);
  useFocusEffect(useCallback(() => {
    let active = true;
    useAppStore.getState().setTabBarCollapsed(false);
    void Promise.all([setlistRepository.get(request.id), setlistRepository.getEntries(request.id)]).then(([value, songs]) => {
      if (active) { setList(value); setName(value?.name ?? ''); setEntries(songs); setFailed(false); setLoading(false); }
    }).catch(() => { if (active) { setFailed(true); setLoading(false); } });
    return () => { active = false; };
  }, [request]));
  const mutate = async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      await action();
      const [value, songs] = await Promise.all([setlistRepository.get(setlistId), setlistRepository.getEntries(setlistId)]);
      setList(value); setEntries(songs); setPickerOpen(false); setEditing(null);
    } catch { Alert.alert('No se pudo guardar', 'El setlist no cambió o no se pudo recargar. Inténtalo de nuevo.'); }
    finally { lock.current = false; setBusy(false); }
  };
  const move = (index: number, delta: -1 | 1) => {
    const ids = entries.map((entry) => entry.item.id);
    const next = index + delta;
    if (!ids[next] || !ids[index]) return;
    [ids[index], ids[next]] = [ids[next]!, ids[index]!];
    void mutate(() => setlistRepository.reorder(setlistId, ids));
  };
  const deleteList = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await setlistRepository.delete(setlistId); router.replace('/setlists'); }
    catch { Alert.alert('No se pudo eliminar', 'Inténtalo de nuevo.'); }
    finally { lock.current = false; setBusy(false); }
  };
  if (loading) return <ScreenState onLayout={onScreenLayout} loading message="Preparando setlist…" />;
  if (failed || !list) return <ScreenState message="Este setlist no está disponible." onRetry={() => router.replace('/setlists')} />;
  const start = () => {
    if (busy || !entries[0]) return;
    useAppStore.getState().startSession(list.id, list.name, entries, entries[0].item.id);
    router.push({ pathname: '/stage/[setlistId]', params: { setlistId: list.id } });
  };
  return <SafeAreaView onLayout={onScreenLayout} edges={['top', 'left', 'right']} className="flex-1 bg-bg">
    <View className="gap-3 p-[18px]">
      <View className="flex-row items-center justify-between gap-3"><ActionButton label="Volver" secondary onPress={() => router.back()} />
        <Text className="flex-1 font-newsreader-semibold text-[24px] text-ink">Preparar setlist</Text></View>
      <TextInput accessibilityLabel="Nombre del setlist" value={name} onChangeText={setName} maxLength={150} editable={!busy}
        className="rounded-xl border border-line bg-surf p-3 font-figtree text-[16px] text-ink" />
      <View className="flex-row flex-wrap gap-2">
        <ActionButton label="Guardar nombre" secondary disabled={busy || !name.trim() || name.trim() === list.name} onPress={() => { void mutate(() => setlistRepository.rename(list.id, name)); }} />
        <ActionButton label="Añadir canción" secondary disabled={busy} onPress={() => setPickerOpen(true)} />
        <ActionButton label="Modo escenario" disabled={busy || entries.length === 0} onPress={start} />
      </View>
    </View>
    <FlatList data={entries} keyExtractor={(entry) => entry.item.id} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 130 + insets.bottom, flexGrow: 1 }}
      ListEmptyComponent={<ScreenState message="Añade las canciones en el orden de tu presentación." />}
      ListFooterComponent={<View className="mt-6"><ActionButton label="Eliminar setlist" secondary disabled={busy} onPress={() => {
        Alert.alert('Eliminar setlist', 'Las canciones seguirán en tu biblioteca.', [ { text: 'Cancelar', style: 'cancel' },
          { text: 'Eliminar', style: 'destructive', onPress: () => { void deleteList(); } } ]);
      }} /></View>}
      renderItem={({ item: entry, index }) => <View className="gap-2 border-b border-line py-[13px]">
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => setEditing(entry)}>
          <Text className="font-figtree-semibold text-[15px] text-ink">{index + 1}. {entry.song.title}</Text>
          <Text className="mt-1 font-figtree text-[13px] text-mute">{entry.song.artist} · {formatKey(entry.item.soundingKey ?? entry.song.originalKey, 'american')} · cejilla {entry.item.capoOffset}</Text>
        </Pressable>
        <View className="flex-row flex-wrap gap-2">
          <ActionButton label="↑" secondary disabled={busy || index === 0} onPress={() => move(index, -1)} />
          <ActionButton label="↓" secondary disabled={busy || index === entries.length - 1} onPress={() => move(index, 1)} />
          <ActionButton label="Tono / cejilla" secondary disabled={busy} onPress={() => setEditing(entry)} />
          <ActionButton label="Quitar" secondary disabled={busy} onPress={() => { void mutate(() => setlistRepository.removeItem(entry.item.id)); }} />
        </View>
      </View>} />
    {pickerOpen && <SongPicker busy={busy} onClose={() => setPickerOpen(false)} onChoose={(id) => { void mutate(() => setlistRepository.addItem(list.id, id)); }} />}
    {editing && <ItemSettings key={editing.item.id} entry={editing} busy={busy} onClose={() => setEditing(null)}
      onSave={(value) => { void mutate(() => setlistRepository.updateItem(editing.item.id, value)); }} />}
  </SafeAreaView>;
}
