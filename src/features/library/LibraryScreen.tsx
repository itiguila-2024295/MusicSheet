import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { ScorePackageImportButton } from '../scores/ScorePackageImportButton';
import { SongShareWorkflow } from '../sharing/SongShareWorkflow';
import { ActionButton } from '@/shared/components/ActionButton';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, FlatList, Pressable, Text, View, useAnimatedValue } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { songRepository } from '@/data/repositories/sqlite-song-repository';
import { Camera, Check, Plus, Trash2, X } from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { LibraryOptionsPanel, defaultLibraryOptions, libraryOptionsLabel } from './LibraryOptionsPanel';
import type { LibraryOptions, LibraryFilter } from '@/domain/songs/types';
import { IconButton } from '@/shared/components/IconButton';
import { ScreenState } from '@/shared/components/ScreenState';
import { useAppStore } from '@/state/app-store';
import { useTheme } from '@/theme/use-theme';
import { useTabBarScroll } from '../navigation/use-tab-bar-scroll';
import { LibrarySearch } from './LibrarySearch';
import { LibraryFilters } from './LibraryFilters';
import { SongRow } from './SongRow';
import { useLibrary } from './use-library';

export function LibraryScreen() {
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deleteLock = useRef(false);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [options, setOptions] = useState<LibraryOptions>(defaultLibraryOptions);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const { songs, loading, failed, retry } = useLibrary(text, filter, options);
  const hasFilters = !!text || filter !== 'all' || !!options.tonic || !!options.mode;
  const cancelSelection = useCallback(() => { if (!deleteLock.current) setSelectedIds(null); }, []);
  const clearFilters = () => { cancelSelection(); setText(''); setFilter('all'); setOptions(defaultLibraryOptions); };
  useFocusEffect(useCallback(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedIds !== null) { cancelSelection(); return true; }
      return false;
    });
    return () => handler.remove();
  }, [selectedIds, cancelSelection]));
  const changeSearch = (value: string) => { cancelSelection(); setText(value); };
  const changeFilter = (value: LibraryFilter) => { cancelSelection(); setFilter(value); if (value === 'recent') setOptions((current) => ({ ...current, sort: 'opened' })); };
  const toggleSong = (id: string) => setSelectedIds((previous) => {
    const next = new Set(previous); if (next.has(id)) next.delete(id); else next.add(id); return next;
  });
  const requestDelete = () => {
    const ids = [...(selectedIds ?? [])];
    if (!ids.length || deleteLock.current) return;
    Alert.alert(ids.length === 1 ? '¿Eliminar esta canción?' : `¿Eliminar estas ${ids.length} canciones?`,
      'Se eliminarán del repertorio y se quitarán de los setlists donde aparezcan. Los setlists y sus demás canciones se conservarán, aunque queden vacíos. Esta acción no se puede deshacer.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => {
          if (deleteLock.current) return;
          deleteLock.current = true; setDeleting(true);
          void songRepository.deleteMany(ids).then(() => { setSelectedIds(null); retry(); }).catch(() => {
            Alert.alert('No se pudieron eliminar las canciones', 'No se aplicó la eliminación. Intenta de nuevo.');
          }).finally(() => { deleteLock.current = false; setDeleting(false); });
        } },
      ]);
  };
  const router = useRouter();
  const theme = useTheme();
  const allVisibleSelected = selectedIds !== null && !!songs.length && songs.every((song) => selectedIds.has(song.id));
  const insets = useSafeAreaInsets();
  const onScroll = useTabBarScroll();
  const collapsed = useAppStore((state) => state.tabBarCollapsed);
  const reducedMotion = useReducedMotion();
  const fabBottom = useAnimatedValue(88);
  useEffect(() => {
    Animated.timing(fabBottom, { toValue: collapsed ? 70 : 88, duration: reducedMotion ? 0 : 300, useNativeDriver: false }).start();
  }, [collapsed, fabBottom, reducedMotion]);
  return <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-bg">
    {selectedIds !== null ? <View className="mx-[18px] mb-2 mt-[18px] min-h-[56px] flex-row items-center gap-1 rounded-2xl border border-line bg-accsoft px-1">
      <Pressable accessibilityRole="button" accessibilityLabel="Cancelar selección" disabled={deleting} onPress={cancelSelection} className="h-11 w-11 items-center justify-center"><X size={20} color={theme.ink} /></Pressable>
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" numberOfLines={1} className="min-w-0 flex-1 font-figtree-semibold text-[15px] text-ink">{selectedIds.size} {selectedIds.size === 1 ? 'seleccionada' : 'seleccionadas'}</Text>
      <Pressable accessibilityRole="checkbox" accessibilityLabel={allVisibleSelected ? 'Deseleccionar todas las visibles' : 'Seleccionar todas las visibles'} accessibilityState={{ checked: allVisibleSelected, disabled: deleting || loading || failed || !songs.length }}
        disabled={deleting || loading || failed || !songs.length} onPress={() => setSelectedIds(allVisibleSelected ? new Set() : new Set(songs.map((song) => song.id)))} className="h-11 w-11 items-center justify-center">
        <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: theme.acc, backgroundColor: allVisibleSelected ? theme.acc : theme.surf }} className="items-center justify-center">{allVisibleSelected && <Check size={15} strokeWidth={2.5} color={theme.onacc} />}</View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={deleting ? 'Eliminando canciones' : selectedIds.size === 1 ? 'Eliminar 1 canción seleccionada' : `Eliminar ${selectedIds.size} canciones seleccionadas`} accessibilityState={{ disabled: deleting || !selectedIds.size }} disabled={deleting || !selectedIds.size} onPress={requestDelete}
        className={`h-11 w-11 items-center justify-center rounded-xl ${deleting || !selectedIds.size ? 'opacity-40' : 'bg-acc'}`}><Trash2 size={20} color={deleting || !selectedIds.size ? theme.mute : theme.onacc} /></Pressable>
    </View> : <View className="flex-row items-center justify-between px-[18px] pb-2 pt-[18px]">
      <Text accessibilityRole="header" className="font-newsreader-semibold text-[24px] text-ink">Mis canciones</Text>
      <IconButton label="Escanear hoja" onPress={() => router.push('/scanner')}>
        <Camera size={20} strokeWidth={1.8} color={theme.ink} />
      </IconButton>
    </View>}
    {!deleting && <><LibrarySearch value={text} onChange={changeSearch} />
    <LibraryFilters value={filter} onChange={changeFilter} />
    <View className="mx-[18px] mb-2 gap-2">
      <View className="flex-row items-center gap-3">
        <View className="flex-1"><ActionButton label="Filtrar y ordenar" secondary onPress={() => setOptionsOpen(true)} /></View>
        {hasFilters && <Pressable accessibilityRole="button" onPress={clearFilters} className="min-h-11 justify-center px-1"><Text className="font-figtree-semibold text-[13px] text-acc">Limpiar filtros</Text></Pressable>}
      </View>
      <Text className="font-figtree text-[12px] text-mute">{libraryOptionsLabel(options)}{!loading && !failed ? ` � ${songs.length} ${songs.length === 1 ? 'canci�n' : 'canciones'}` : ''}</Text>
    </View></>}
    {optionsOpen && <LibraryOptionsPanel value={options} onClose={() => setOptionsOpen(false)} onApply={(value) => { cancelSelection(); setOptions(value); setOptionsOpen(false); }} />}
    {selectedIds === null && <View className="mx-[18px] mb-2"><ActionButton label="Compartir / Exportar canciones" secondary onPress={() => setSelecting(true)} /><ScorePackageImportButton /></View>}
    {loading ? <ScreenState loading message="Buscando canciones…" /> : failed ?
      <ScreenState message="No se pudo cargar el repertorio." onRetry={retry} /> :
      <FlatList data={songs} keyExtractor={(song) => song.id} onScroll={onScroll} scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 110 + insets.bottom, flexGrow: 1 }}
        ListEmptyComponent={<View className="flex-1 justify-center"><ScreenState message={options.tonic || options.mode ? 'No hay canciones con estos filtros. Prueba otra tonalidad o limpia los filtros.' : text ? 'No encontramos canciones con esa búsqueda.' : filter === 'favorites' ? 'Aún no tienes canciones favoritas.' : filter === 'recent' ? 'Las canciones que abras aparecerán aquí.' : 'Tu repertorio está vacío.'} /></View>}
        extraData={selectedIds}
        renderItem={({ item }) => <SongRow song={item} selecting={selectedIds !== null} selected={selectedIds?.has(item.id) ?? false} disabled={deleting}
          onLongPress={() => { if (selectedIds === null) setSelectedIds(new Set([item.id])); }}
          onPress={() => selectedIds !== null ? toggleSong(item.id) : router.push({ pathname: '/songs/[songId]', params: { songId: item.id } })} />} />}
    {selecting && <SongShareWorkflow onClose={() => setSelecting(false)} />}
    {selectedIds === null && <Animated.View style={{ position: 'absolute', right: 18, bottom: Animated.add(fabBottom, insets.bottom) }}>
      <Pressable accessibilityRole="button" onPress={() => Alert.alert('Nueva canción', 'Elige cómo quieres añadirla a tu repertorio.', [
        { text: 'Agregar partitura', onPress: () => router.push({ pathname: '/scores/[songId]', params: { songId: 'new' } }) },
        { text: 'Escribir canción', onPress: () => router.push('/editor/new') },
        { text: 'Escanear hoja', onPress: () => router.push('/scanner') },
        { text: 'Cancelar', style: 'cancel' },
      ])}
        className="flex-row items-center gap-2 rounded-[16px] bg-acc px-4 py-3">
        <Plus size={20} strokeWidth={1.8} color={theme.onacc} />
        <Text className="font-figtree-semibold text-[14px] text-onacc">Nueva canción</Text>
      </Pressable>
    </Animated.View>}
  </SafeAreaView>;
}
