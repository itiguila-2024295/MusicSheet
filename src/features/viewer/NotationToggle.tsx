import { Pressable, Text, View } from 'react-native';
import { useAppStore } from '@/state/app-store';
import type { NotationSystem } from '@/domain/music/types';

export function NotationToggle() {
  const notation = useAppStore((state) => state.notation);
  const options: readonly { value: NotationSystem; label: string }[] = [
    { value: 'american', label: 'C D E' }, { value: 'latin', label: 'Do Re Mi' },
  ];
  return <View className="flex-row self-start overflow-hidden rounded-[10px] border border-line">
    {options.map(({ value, label }) => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: notation === value }}
      hitSlop={4} onPress={() => useAppStore.getState().setNotation(value)} className={`px-[9px] py-[6px] ${notation === value ? 'bg-accsoft' : ''}`}>
      <Text className={`text-[12px] ${notation === value ? 'font-figtree-semibold text-acc' : 'font-figtree text-mute'}`}>{label}</Text>
    </Pressable>)}
  </View>;
}
