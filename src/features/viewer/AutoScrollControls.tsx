import { Pressable, Text, View } from 'react-native';
import { ChevronsDown } from 'lucide-react-native';
import { useAppStore } from '@/state/app-store';
import { useTheme } from '@/theme/use-theme';

const speeds = [{ value: 8, label: 'Lenta' }, { value: 1000 / 60, label: 'Media' }, { value: 32, label: 'Rápida' }];

export function AutoScrollControls() {
  const enabled = useAppStore((state) => state.autoScrollEnabled);
  const speed = useAppStore((state) => state.autoScrollPixelsPerSecond);
  const theme = useTheme();
  return <View className="mt-2 gap-2">
    <View className="flex-row items-center gap-[6px]">
      <ChevronsDown size={20} strokeWidth={1.8} color={theme.mute} />
      <Text className="flex-1 font-figtree text-[12px] text-mute" accessibilityLiveRegion="polite">{enabled ? `Velocidad ${speeds.find((option) => option.value === speed)?.label.toLowerCase() ?? 'media'}` : 'Auto-scroll apagado'}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={enabled ? 'Detener auto-scroll' : 'Iniciar auto-scroll'}
        onPress={() => useAppStore.getState().setAutoScrollEnabled(!enabled)} className="rounded-[10px] border border-line bg-accsoft px-[9px] py-[6px]">
        <Text className="font-figtree-semibold text-[12px] text-acc">{enabled ? 'Detener' : 'Iniciar'}</Text>
      </Pressable>
    </View>
    <View className="flex-row items-center gap-2">
      <Text className="font-figtree text-[12px] text-mute">Velocidad</Text>
      <View className="flex-row overflow-hidden rounded-[10px] border border-line">
        {speeds.map((option) => <Pressable key={option.label} accessibilityRole="button" accessibilityState={{ selected: speed === option.value }}
          onPress={() => useAppStore.getState().setAutoScrollSpeed(option.value)} className={`px-[9px] py-[6px] ${speed === option.value ? 'bg-accsoft' : ''}`}>
          <Text className={`font-figtree text-[12px] ${speed === option.value ? 'text-acc' : 'text-mute'}`}>{option.label}</Text>
        </Pressable>)}
      </View>
    </View>
  </View>;
}
