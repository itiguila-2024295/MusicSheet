import { Pressable, Text, View } from 'react-native';
import type { MusicalKey, NoteName } from '@/domain/music/types';
import { formatKey } from '@/domain/music/notation';
import { noteIndex } from '@/domain/music/key-spelling';

const notes: readonly NoteName[] = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

export function KeySettings({ value, onChange }: { value: MusicalKey; onChange: (key: MusicalKey) => void }) {
  return <View className="gap-2">
    <View className="flex-row flex-wrap gap-[6px]">
      {notes.map((tonic) => <Pressable key={tonic} accessibilityRole="button" accessibilityLabel={`Tono ${tonic}`}
        accessibilityState={{ selected: noteIndex(value.tonic) === noteIndex(tonic) }} onPress={() => onChange({ ...value, tonic })}
        className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border px-2 ${noteIndex(value.tonic) === noteIndex(tonic) ? 'border-acc bg-accsoft' : 'border-line bg-surf'}`}>
        <Text className="font-newsreader-semibold text-[17px] text-ink">{tonic}</Text>
      </Pressable>)}
    </View>
    <View className="flex-row items-center gap-2">
      {(['major', 'minor'] as const).map((mode) => <Pressable key={mode} accessibilityRole="button"
        accessibilityState={{ selected: value.mode === mode }} onPress={() => onChange({ ...value, mode })}
        className={`min-h-[44px] justify-center rounded-[10px] border px-3 ${value.mode === mode ? 'border-acc bg-accsoft' : 'border-line bg-surf'}`}>
        <Text className="font-figtree text-[13px] text-ink">{mode === 'major' ? 'Mayor' : 'Menor'}</Text>
      </Pressable>)}
      <Text className="font-newsreader text-[18px] text-acc">{formatKey(value, 'american')}</Text>
    </View>
  </View>;
}
