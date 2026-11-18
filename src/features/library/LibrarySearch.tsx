import { TextInput, View } from 'react-native';
import { Search } from 'lucide-react-native';
import { useTheme } from '@/theme/use-theme';

export function LibrarySearch({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const theme = useTheme();
  return <View className="mx-[18px] mb-[10px] mt-[6px] flex-row items-center gap-[10px] rounded-[14px] border border-line bg-surf px-[13px] py-[11px]">
    <Search size={20} strokeWidth={1.8} color={theme.mute} />
    <TextInput value={value} onChangeText={onChange} accessibilityLabel="Buscar título, letra o autor"
      placeholder="Buscar título, letra o autor" placeholderTextColor={theme.mute}
      selectionColor={theme.acc} autoCorrect={false} returnKeyType="search"
      className="min-w-0 flex-1 p-0 font-figtree text-[14px] text-ink" />
  </View>;
}
