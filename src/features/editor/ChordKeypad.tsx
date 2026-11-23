import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { parseChord } from '@/domain/music/chord-parser';
import { ActionButton } from '@/shared/components/ActionButton';

interface ChordKeypadProps {
  word: string; start: number; initialChord: string | null;
  onApply: (offset: number, chord: string | null) => void;
  onClose: () => void;
}

export function ChordKeypad({ word, start, initialChord, onApply, onClose }: ChordKeypadProps) {
  const parsed = initialChord ? parseChord(initialChord) : null;
  const [root, setRoot] = useState(parsed?.root[0] ?? 'C');
  const [accidental, setAccidental] = useState(parsed?.root.slice(1) ?? '');
  const [suffix, setSuffix] = useState(parsed?.suffix ?? '');
  const [bass, setBass] = useState<string | null>(parsed?.bass ?? null);
  const [offset, setOffset] = useState(0);
  const chord = root + accidental + suffix + (bass ? '/' + bass : '');
  const options = (values: readonly string[], value: string, select: (next: string) => void) => <View className="flex-row flex-wrap gap-2">
    {values.map((option) => <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: value === option }}
      onPress={() => select(option)} className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] border px-3 ${value === option ? 'border-acc bg-accsoft' : 'border-line bg-surf'}`}>
      <Text className="font-figtree-semibold text-[15px] text-ink">{option || 'Natural'}</Text>
    </Pressable>)}
  </View>;
  let position = 0;
  const letters = Array.from(word).map((letter) => { const index = position; position += letter.length; return { letter, index }; });
  return <Modal visible transparent animationType="slide" onRequestClose={onClose}>
    <View className="flex-1 justify-end bg-black/50"><SafeAreaView edges={['bottom']} className="max-h-[90%] rounded-t-[24px] bg-bg px-[18px] pt-[18px]">
      <ScrollView keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" className="mb-3 font-newsreader-semibold text-[24px] text-ink">Colocar acorde: {chord}</Text>
        <Text className="mb-2 font-figtree text-[13px] text-mute">Toca la letra donde empieza el acorde o la sílaba.</Text>
        <View className="mb-4 flex-row flex-wrap gap-1">{letters.map(({ letter, index }) => <Pressable key={index} accessibilityRole="button"
          accessibilityLabel={`Colocar antes de ${word.slice(index)}`} accessibilityState={{ selected: offset === index }}
          onPress={() => setOffset(index)} className={`min-h-[44px] min-w-[32px] items-center justify-center rounded-lg border ${offset === index ? 'border-acc bg-accsoft' : 'border-line'}`}>
          <Text className="font-figtree text-[18px] text-ink">{letter}</Text>
        </Pressable>)}</View>
        {options(['C', 'D', 'E', 'F', 'G', 'A', 'B'], root, setRoot)}
        <View className="my-3">{options(['', '#', 'b'], accidental, setAccidental)}</View>
        {options(['', 'm', '7', 'm7', 'maj7', 'sus4', 'dim'], suffix, setSuffix)}
        <Text className="mb-2 mt-4 font-figtree-medium text-[13px] text-ink">Bajo alterno</Text>
        {options(['Sin bajo', 'C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], bass ?? 'Sin bajo', (value) => setBass(value === 'Sin bajo' ? null : value))}
        <View className="my-4 gap-2">
          <ActionButton label={`Aplicar ${chord}`} onPress={() => onApply(start + offset, chord)} />
          <ActionButton label="Quitar acorde en esta posición" secondary onPress={() => onApply(start + offset, null)} />
          <ActionButton label="Cancelar" secondary onPress={onClose} />
        </View>
      </ScrollView>
    </SafeAreaView></View>
  </Modal>;
}
