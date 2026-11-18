import { Pressable, Text, View } from 'react-native';
import { useAppStore } from '@/state/app-store';
import { themes } from '@/theme/tokens';
import type { AppThemeName } from '@/theme/types';

const options: readonly { name: AppThemeName; label: string }[] = [
  { name: 'guitarra', label: 'Guitarra' }, { name: 'piano', label: 'Piano' }, { name: 'chelo', label: 'Violonchelo' },
];

export function ThemeSelector() {
  const selected = useAppStore((state) => state.theme);
  return <View className="flex-row flex-wrap gap-2">
    {options.map(({ name, label }) => <Pressable key={name} accessibilityRole="button"
      accessibilityState={{ selected: selected === name }} onPress={() => useAppStore.getState().setTheme(name)}
      className={`flex-row items-center gap-2 rounded-full border px-[14px] py-[9px] ${selected === name ? 'border-acc bg-acc' : 'border-line'}`}>
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: themes[name].acc, borderWidth: 1, borderColor: '#80808080' }} />
      <Text className={`font-figtree-medium text-[14px] ${selected === name ? 'text-onacc' : 'text-ink'}`}>{label}</Text>
    </Pressable>)}
  </View>;
}
