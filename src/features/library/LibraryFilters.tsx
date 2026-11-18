import { Pressable, Text, View } from 'react-native';
import type { LibraryFilter } from '@/domain/songs/types';

const filters: readonly { value: LibraryFilter; label: string }[] = [
  { value: 'all', label: 'Todas' }, { value: 'favorites', label: 'Favoritas' }, { value: 'recent', label: 'Recientes' },
];

export function LibraryFilters({ value, onChange }: { value: LibraryFilter; onChange: (filter: LibraryFilter) => void }) {
  return <View className="flex-row gap-2 px-[18px] pb-[10px]">
    {filters.map((filter) => <Pressable key={filter.value} accessibilityRole="button" hitSlop={5}
      accessibilityState={{ selected: value === filter.value }} onPress={() => onChange(filter.value)}
      className={`rounded-full border px-3 py-[6px] ${value === filter.value ? 'border-acc bg-accsoft' : 'border-line'}`}>
      <Text className={`font-figtree text-[13px] ${value === filter.value ? 'text-acc' : 'text-mute'}`}>{filter.label}</Text>
    </Pressable>)}
  </View>;
}
