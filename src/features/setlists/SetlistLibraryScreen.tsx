import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Setlist } from '@/domain/setlists/types';
import { setlistRepository } from '@/data/repositories/sqlite-setlist-repository';
import { ActionButton } from '@/shared/components/ActionButton';
import { ScreenState } from '@/shared/components/ScreenState';
import { useTheme } from '@/theme/use-theme';
import { useAppStore } from '@/state/app-store';

export function SetlistLibraryScreen() {
  const [lists, setLists] = useState<readonly Setlist[]>([]);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  useFocusEffect(useCallback(() => {
    let active = true;
    useAppStore.getState().setTabBarCollapsed(false);
    void setlistRepository.list().then((value) => { if (active) { setLists(value); setLoading(false); setFailed(false); } })
      .catch(() => { if (active) { setFailed(true); setLoading(false); } });
    return () => { active = false; };
  }, []));
  const create = async () => {
    if (busy || !name.trim()) return;
    setBusy(true);
    try {
      const list = await setlistRepository.create(name);
      setName('');
      setLists(await setlistRepository.list());
      router.push({ pathname: '/setlists/[setlistId]', params: { setlistId: list.id } });
    } catch { Alert.alert('No se pudo crear', 'Revisa el nombre e inténtalo de nuevo.'); }
    finally { setBusy(false); }
  };
  return <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-bg">
    <Text accessibilityRole="header" className="px-[18px] pb-4 pt-[18px] font-newsreader-semibold text-[24px] text-ink">Mis setlists</Text>
    <View className="mx-[18px] mb-3 gap-2 rounded-[16px] border border-line bg-surf p-3">
      <TextInput accessibilityLabel="Nombre del nuevo setlist" value={name} onChangeText={setName} maxLength={150}
        placeholder="Viernes en vivo" placeholderTextColor={theme.mute} editable={!busy}
        className="rounded-xl border border-line p-3 font-figtree text-[15px] text-ink" />
      <ActionButton label={busy ? 'Creando…' : 'Nuevo setlist'} disabled={busy || !name.trim()} onPress={() => { void create(); }} />
    </View>
    {loading ? <ScreenState loading message="Cargando setlists…" /> : failed ? <ScreenState message="No se pudieron cargar los setlists. Vuelve a abrir esta pestaña." /> :
      <FlatList data={lists} keyExtractor={(item) => item.id} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 120 + insets.bottom, flexGrow: 1 }}
        ListEmptyComponent={<ScreenState message="Crea tu primer setlist y organiza las canciones de tu presentación." />}
        renderItem={({ item }) => <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/setlists/[setlistId]', params: { setlistId: item.id } })}
          className="border-b border-line py-4">
          <Text className="font-figtree-semibold text-[16px] text-ink">{item.name}</Text>
          <Text className="mt-1 font-figtree text-[13px] text-mute">Preparar canciones y tonos</Text>
        </Pressable>} />}
  </SafeAreaView>;
}
