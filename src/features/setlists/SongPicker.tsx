import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/shared/components/ActionButton';
import { ScreenState } from '@/shared/components/ScreenState';
import { LibrarySearch } from '../library/LibrarySearch';
import { SongRow } from '../library/SongRow';
import { useLibrary } from '../library/use-library';

export function SongPicker({ busy, onChoose, onClose, embedded = false }: { embedded?: boolean; busy: boolean; onChoose: (id: string) => void; onClose: () => void }) {
  const [search, setSearch] = useState('');
  const { songs, loading, failed, retry } = useLibrary(search, 'all');
  const content = <>
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-row items-center justify-between gap-3 p-[18px]">
        <Text className="font-newsreader-semibold text-[24px] text-ink">Añadir canción</Text>
        <ActionButton label="Cerrar" secondary disabled={busy} onPress={onClose} />
      </View>
      <LibrarySearch value={search} onChange={setSearch} />
      {loading ? <ScreenState loading message="Buscando canciones…" /> : failed ? <ScreenState message="No se pudieron cargar las canciones." onRetry={retry} /> :
        <FlatList data={songs} keyExtractor={(song) => song.id} contentContainerStyle={{ padding: 18, flexGrow: 1 }} keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<ScreenState message="No hay canciones con esa búsqueda." />}
          renderItem={({ item }) => <SongRow song={item} onPress={() => { if (!busy) onChoose(item.id); }} />} />}
    </SafeAreaView>
  </>;
  return embedded ? content : <Modal visible animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}>{content}</Modal>;
}
