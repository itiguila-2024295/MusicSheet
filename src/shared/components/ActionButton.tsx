import { Pressable, Text } from 'react-native';

export function ActionButton({ label, onPress, disabled = false, secondary = false }: {
  label: string; onPress: () => void; disabled?: boolean; secondary?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    className={`min-h-[44px] items-center justify-center rounded-xl border px-4 py-3 ${secondary ? 'border-line bg-surf' : 'border-acc bg-acc'} ${disabled ? 'opacity-40' : ''}`}>
    <Text className={`font-figtree-semibold text-[13px] ${secondary ? 'text-ink' : 'text-onacc'}`}>{label}</Text>
  </Pressable>;
}
