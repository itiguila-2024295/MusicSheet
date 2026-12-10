import { Pressable, Text, View } from 'react-native';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react-native';
import { useAppStore } from '@/state/app-store';
import { stageTokens } from '@/theme/stage-tokens';
import { StageOptions } from './StageOptions';

export function StageNavigationBar({ canPrevious, nextTitle }: { canPrevious: boolean; nextTitle: string | null }) {
  const previous = useAppStore((state) => state.previousSong);
  const next = useAppStore((state) => state.nextSong);
  return <View className="mx-[14px] mb-1 mt-1 flex-row items-center gap-1 rounded-2xl border border-line bg-surf p-1">
    <Pressable accessibilityRole="button" accessibilityLabel="Canción anterior" accessibilityState={{ disabled: !canPrevious }} disabled={!canPrevious} onPress={previous}
      className={`h-11 w-11 items-center justify-center rounded-xl ${canPrevious ? '' : 'opacity-30'}`}><ArrowLeft size={21} color={stageTokens.ink} /></Pressable>
    <Text numberOfLines={1} accessibilityLabel={nextTitle ? `Siguiente canción: ${nextTitle}` : 'Última canción del setlist'} className="min-w-0 flex-1 font-figtree-medium text-[13px] text-mute">{nextTitle ? `Siguiente: ${nextTitle}` : 'Última canción'}</Text>
    <StageOptions compact />
    <Pressable accessibilityRole="button" accessibilityLabel="Canción siguiente" accessibilityState={{ disabled: nextTitle === null }} disabled={nextTitle === null} onPress={next}
      className={`h-11 w-11 items-center justify-center rounded-xl ${nextTitle === null ? 'opacity-30' : ''}`}><ArrowRight size={21} color={stageTokens.ink} /></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Minimizar navegación" onPress={() => useAppStore.getState().setStageDockVisible(false)} className="h-11 w-11 items-center justify-center rounded-xl"><ChevronDown size={19} color={stageTokens.acc} /></Pressable>
  </View>;
}
