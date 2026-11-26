import { Text, View } from 'react-native';
import { useAppStore } from '@/state/app-store';
import { ActionButton } from './ActionButton';
export function ReadingSizeControls({ mode }: { mode: 'viewer' | 'stage' }) {
  const zoom = useAppStore((state) => mode === 'viewer' ? state.viewerZoom : state.stageZoom);
  const set = (value: number) => useAppStore.getState().setReadingZoom(mode, value);
  return <View className="flex-row flex-wrap items-center gap-2">
    <ActionButton label="A−" secondary disabled={zoom <= 0.65} onPress={() => set(zoom - 0.1)} />
    <Text className="font-figtree text-[13px] text-mute">{Math.round(zoom * 100)} %</Text>
    <ActionButton label="A+" secondary disabled={zoom >= 2} onPress={() => set(zoom + 0.1)} />
    {zoom !== 1 && <ActionButton label="Restablecer tamaño" secondary onPress={() => set(1)} />}
  </View>;
}
