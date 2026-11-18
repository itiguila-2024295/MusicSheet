import { Pressable, Text, View } from 'react-native';
import { validateCapo } from '@/domain/music/capo';
import { useAppStore } from '@/state/app-store';

export function CapoStepper() {
  const capo = useAppStore((state) => state.capoOffset);
  const change = (delta: number) => {
    const state = useAppStore.getState();
    const next = state.capoOffset + delta;
    if (next >= 0 && next <= 11) state.setCapoOffset(validateCapo(next));
  };
  return <View className="flex-row items-center gap-[6px]">
    <Text className="font-figtree text-[12px] text-mute">Cejilla</Text>
    <View className="flex-row items-center overflow-hidden rounded-[10px] border border-line">
      <Pressable accessibilityRole="button" accessibilityLabel="Bajar cejilla" accessibilityState={{ disabled: capo === 0 }} disabled={capo === 0}
        onPress={() => change(-1)} className="px-[9px] py-[6px]">
        <Text className="font-figtree text-[12px] text-mute">−</Text>
      </Pressable>
      <Text accessibilityLabel={`Cejilla ${capo}`} className="min-w-[28px] text-center font-figtree text-[12px] text-ink">{capo}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Subir cejilla" accessibilityState={{ disabled: capo === 11 }} disabled={capo === 11}
        onPress={() => change(1)} className="px-[9px] py-[6px]">
        <Text className="font-figtree text-[12px] text-mute">+</Text>
      </Pressable>
    </View>
  </View>;
}
