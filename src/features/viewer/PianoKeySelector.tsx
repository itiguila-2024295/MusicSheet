import { Pressable, Text, View } from 'react-native';
import { noteIndex, prefersFlats, spellNote } from '@/domain/music/key-spelling';
import { useAppStore } from '@/state/app-store';
import { useTheme } from '@/theme/use-theme';
import type { PitchClass } from '@/domain/music/types';

const whiteKeys: readonly PitchClass[] = [0, 2, 4, 5, 7, 9, 11];
const blackKeys = [{ note: 1, position: 1 }, { note: 3, position: 2 }, { note: 6, position: 4 }, { note: 8, position: 5 }, { note: 10, position: 6 }] as const;

export function PianoKeySelector() {
  const key = useAppStore((state) => state.soundingKey);
  const theme = useTheme();
  const active = key ? noteIndex(key.tonic) : 7;
  const select = (index: PitchClass) => {
    const state = useAppStore.getState();
    const mode = state.soundingKey?.mode ?? 'major';
    state.setSoundingKey({ tonic: spellNote(index, prefersFlats(index, mode)), mode });
  };
  return <View className="h-[54px] flex-row overflow-hidden rounded-[6px]" accessibilityLabel="Selector de tono">
    {whiteKeys.map((index) => <Pressable key={index} accessibilityRole="button" accessibilityLabel={`Tono ${spellNote(index, false)}`}
      accessibilityState={{ selected: active === index }} onPress={() => select(index)}
      style={{ flex: 1, borderWidth: 1, borderColor: active === index ? theme.acc : '#BDB3A4', backgroundColor: active === index ? theme.acc : '#FBF8F1', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 3, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }}>
      <Text className="font-figtree text-[10px]" style={{ color: active === index ? theme.onacc : '#6B6155' }}>{spellNote(index, false)}</Text>
    </Pressable>)}
    {blackKeys.map(({ note, position }) => <Pressable key={note} accessibilityRole="button" accessibilityLabel={`Tono ${spellNote(note, false)}`}
      accessibilityState={{ selected: active === note }} onPress={() => select(note)}
      style={{ position: 'absolute', top: 0, left: `${position * 100 / 7 - 4.5}%`, width: '9%', height: '60%', zIndex: 2, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: active === note ? theme.acc : '#161412' }} />)}
  </View>;
}
