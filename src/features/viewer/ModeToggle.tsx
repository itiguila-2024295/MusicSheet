import { Pressable, Text, View } from 'react-native';
import { useAppStore } from '@/state/app-store';
import type { MusicalKey } from '@/domain/music/types';

const options: readonly { value: MusicalKey['mode']; label: string }[] = [
  { value: 'major', label: 'Mayor' }, { value: 'minor', label: 'Menor' },
];

export function ModeToggle() {
  const mode = useAppStore((state) => state.soundingKey?.mode);
  return <View className="mt-[9px] flex-row items-center gap-2">
    <Text className="font-figtree text-[12px] text-mute">Modo</Text>
    <View className="flex-row overflow-hidden rounded-[10px] border border-line">
      {options.map(({ value, label }) => <Pressable key={value} accessibilityRole="button"
        accessibilityLabel={`Modo ${label.toLowerCase()}`} accessibilityState={{ selected: mode === value }}
        onPress={() => useAppStore.getState().setMode(value)} className={`px-[9px] py-[6px] ${mode === value ? 'bg-accsoft' : ''}`}>
        <Text className={`text-[12px] ${mode === value ? 'font-figtree-semibold text-acc' : 'font-figtree text-mute'}`}>{label}</Text>
      </Pressable>)}
    </View>
  </View>;
}
