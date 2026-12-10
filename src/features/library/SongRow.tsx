import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { formatKey } from '@/domain/music/notation';
import type { Song } from '@/domain/songs/types';
import { useAppStore } from '@/state/app-store';
import { useTheme } from '@/theme/use-theme';

export function SongRow({ song, onPress, onLongPress, selecting = false, selected = false, disabled = false }: { song: Song; onPress: () => void; onLongPress?: () => void; selecting?: boolean; selected?: boolean; disabled?: boolean }) {
  const notation = useAppStore((state) => state.notation);
  const theme = useTheme();
  return <Pressable accessibilityRole={selecting ? 'checkbox' : 'button'} accessibilityState={{ checked: selecting ? selected : undefined, disabled }} disabled={disabled} onPress={onPress} onLongPress={onLongPress} delayLongPress={1000}
    accessibilityActions={onLongPress && !selecting ? [{ name: 'longpress', label: 'Seleccionar canción' }] : undefined}
    onAccessibilityAction={(event) => { if (event.nativeEvent.actionName === 'longpress') onLongPress?.(); }}
    accessibilityLabel={`${song.title}, ${song.artist}, ${formatKey(song.originalKey, notation)}`}
    className={`flex-row items-center gap-3 border-b border-line py-[13px] ${selected ? 'bg-accsoft' : ''}`}>
    {selecting && <View pointerEvents="none" accessible={false} style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: selected ? theme.acc : theme.line, backgroundColor: selected ? theme.acc : theme.surf }} className="items-center justify-center">
      {selected && <Check size={15} strokeWidth={2.5} color={theme.onacc} />}
    </View>}
    <View className="min-w-0 flex-1">
      <Text className="font-figtree-semibold text-[15px] text-ink">{song.title}</Text>
      <Text className="font-figtree text-[13px] text-mute">{song.artist}</Text>
    </View>
    <Text className="min-w-[34px] text-right font-newsreader-semibold text-[17px] text-acc">{formatKey(song.originalKey, notation)}</Text>
  </Pressable>;
}
