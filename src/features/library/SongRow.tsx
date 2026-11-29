import { Pressable, Text, View } from 'react-native';
import { formatKey } from '@/domain/music/notation';
import type { Song } from '@/domain/songs/types';
import { useAppStore } from '@/state/app-store';

export function SongRow({ song, onPress, onLongPress, selecting = false, selected = false, disabled = false }: { song: Song; onPress: () => void; onLongPress?: () => void; selecting?: boolean; selected?: boolean; disabled?: boolean }) {
  const notation = useAppStore((state) => state.notation);
  return <Pressable accessibilityRole={selecting ? 'checkbox' : 'button'} accessibilityState={{ checked: selecting ? selected : undefined, disabled }} disabled={disabled} onPress={onPress} onLongPress={onLongPress} delayLongPress={1500}
    accessibilityActions={onLongPress && !selecting ? [{ name: 'longpress', label: 'Seleccionar canción' }] : undefined}
    onAccessibilityAction={(event) => { if (event.nativeEvent.actionName === 'longpress') onLongPress?.(); }}
    accessibilityLabel={`${song.title}, ${song.artist}, ${formatKey(song.originalKey, notation)}`}
    className={`flex-row items-center gap-3 border-b border-line py-[13px] ${selected ? 'bg-accsoft' : ''}`}>
    {selecting && <Text className="w-6 text-center font-figtree-semibold text-acc">{selected ? '☑' : '☐'}</Text>}
    <View className="min-w-0 flex-1">
      <Text className="font-figtree-semibold text-[15px] text-ink">{song.title}</Text>
      <Text className="font-figtree text-[13px] text-mute">{song.artist}</Text>
    </View>
    <Text className="min-w-[34px] text-right font-newsreader-semibold text-[17px] text-acc">{formatKey(song.originalKey, notation)}</Text>
  </Pressable>;
}
