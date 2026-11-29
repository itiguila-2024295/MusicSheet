import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Song } from '@/domain/songs/types';
import { LibrarySearch } from '../library/LibrarySearch';
import { useLibrary } from '../library/use-library';
import { ActionButton } from '@/shared/components/ActionButton';
import { ScreenState } from '@/shared/components/ScreenState';
export function SongSelection({ onClose, onConfirm, embedded = false }: { embedded?: boolean; onClose: () => void; onConfirm: (songs: readonly Song[]) => void }) {
  const [query, setQuery] = useState(''); const { songs, loading, failed, retry } = useLibrary(query, 'all');
  const [selected, setSelected] = useState<readonly Song[]>([]);
  const toggle = (song: Song) => setSelected((previous) => previous.some((value) => value.id === song.id) ? previous.filter((value) => value.id !== song.id) : previous.length < 50 ? [...previous, song] : previous);
  const content = <><SafeAreaView className="flex-1 bg-bg">
    <View className="gap-3 p-[18px]"><Text className="font-newsreader-semibold text-[24px] text-ink">Compartir canciones</Text>
      <Text className="font-figtree text-mute">Selecciona hasta 50 canciones. El orden de selección será el orden de exportación.</Text>
      <View className="flex-row flex-wrap gap-2"><ActionButton label="Cancelar" secondary onPress={onClose} /><ActionButton label={`Continuar (${selected.length})`} disabled={!selected.length} onPress={() => onConfirm(selected)} /></View>
    </View><LibrarySearch value={query} onChange={setQuery} />
    {loading ? <ScreenState loading message="Buscando canciones…" /> : failed ? <ScreenState message="No se pudo cargar el repertorio." onRetry={retry} /> :
      <FlatList data={songs} keyExtractor={(song) => song.id} contentContainerStyle={{ padding: 18 }} extraData={selected} renderItem={({ item }) => {
        const checked = selected.some((song) => song.id === item.id);
        return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => toggle(item)} className="mb-2 rounded-xl border border-line bg-surf p-3">
          <Text className="font-figtree-semibold text-ink">{checked ? '✓ ' : ''}{item.title}</Text><Text className="font-figtree text-mute">{item.artist}</Text>
        </Pressable>;
      }} />}
  </SafeAreaView></>;
  return embedded ? content : <Modal visible animationType="slide" onRequestClose={onClose}>{content}</Modal>;
}
