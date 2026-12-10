import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { LibraryOptions, SongSort } from '@/domain/songs/types';
import type { NoteName } from '@/domain/music/types';
import { AppModal } from '@/shared/components/AppDialog';
import { ActionButton } from '@/shared/components/ActionButton';

const tonics: readonly { value: NoteName; label: string }[] = [
  { value: 'C', label: 'Do' }, { value: 'Db', label: 'Do♯ / Re♭' }, { value: 'D', label: 'Re' },
  { value: 'Eb', label: 'Re♯ / Mi♭' }, { value: 'E', label: 'Mi' }, { value: 'F', label: 'Fa' },
  { value: 'Gb', label: 'Fa♯ / Sol♭' }, { value: 'G', label: 'Sol' }, { value: 'Ab', label: 'Sol♯ / La♭' },
  { value: 'A', label: 'La' }, { value: 'Bb', label: 'La♯ / Si♭' }, { value: 'B', label: 'Si' },
];
const sorts: readonly { value: SongSort; label: string }[] = [
  { value: 'title-asc', label: 'Título: A–Z' }, { value: 'title-desc', label: 'Título: Z–A' },
  { value: 'created', label: 'Añadidas recientemente' }, { value: 'updated', label: 'Modificadas recientemente' },
  { value: 'opened', label: 'Abiertas recientemente' },
];
export const defaultLibraryOptions: LibraryOptions = { sort: 'title-asc' };
export function libraryOptionsLabel(options: LibraryOptions): string {
  return [tonics.find((item) => item.value === options.tonic)?.label,
    options.mode === 'major' ? 'Mayor' : options.mode === 'minor' ? 'Menor' : undefined,
    sorts.find((item) => item.value === options.sort)?.label].filter(Boolean).join(' · ');
}
function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={onPress}
    className={`min-h-11 justify-center rounded-xl border px-3 py-2 ${selected ? 'border-acc bg-accsoft' : 'border-line bg-surf'}`}>
    <Text className={`font-figtree text-[14px] ${selected ? 'text-acc' : 'text-ink'}`}>{label}</Text>
  </Pressable>;
}
export function LibraryOptionsPanel({ value, onApply, onClose }: { value: LibraryOptions; onApply: (options: LibraryOptions) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(value);
  return <AppModal animationType="slide" onRequestClose={onClose}>
    <SafeAreaView className="flex-1 bg-bg">
      <View className="flex-row items-center justify-between px-[18px] py-3">
        <Text accessibilityRole="header" className="font-newsreader-semibold text-[25px] text-ink">Filtrar y ordenar</Text>
        <Pressable accessibilityRole="button" onPress={onClose} className="min-h-11 justify-center px-2"><Text className="font-figtree text-acc">Cancelar</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
        <Text className="font-figtree-semibold text-ink">Tonalidad original</Text>
        <Text className="font-figtree text-mute">No incluye cambios temporales del visor ni del setlist.</Text>
        <View className="flex-row flex-wrap gap-2">
          <Choice label="Todas" selected={!draft.tonic} onPress={() => setDraft({ ...draft, tonic: undefined })} />
          {tonics.map((item) => <Choice key={item.value} label={item.label} selected={draft.tonic === item.value} onPress={() => setDraft({ ...draft, tonic: item.value })} />)}
        </View>
        <Text className="mt-2 font-figtree-semibold text-ink">Modo</Text>
        <View className="flex-row flex-wrap gap-2">
          <Choice label="Ambos" selected={!draft.mode} onPress={() => setDraft({ ...draft, mode: undefined })} />
          <Choice label="Mayor" selected={draft.mode === 'major'} onPress={() => setDraft({ ...draft, mode: 'major' })} />
          <Choice label="Menor" selected={draft.mode === 'minor'} onPress={() => setDraft({ ...draft, mode: 'minor' })} />
        </View>
        <Text className="mt-2 font-figtree-semibold text-ink">Ordenar por</Text>
        {sorts.map((item) => <Choice key={item.value} label={item.label} selected={draft.sort === item.value} onPress={() => setDraft({ ...draft, sort: item.value })} />)}
      </ScrollView>
      <View className="gap-2 border-t border-line p-[18px]">
        <ActionButton label="Restablecer opciones" secondary onPress={() => setDraft(defaultLibraryOptions)} />
        <ActionButton label="Aplicar" onPress={() => onApply(draft)} />
      </View>
    </SafeAreaView>
  </AppModal>;
}
