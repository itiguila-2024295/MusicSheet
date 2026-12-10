import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardFormScrollView } from '@/shared/components/KeyboardFormScrollView';
import { SafeAreaView } from 'react-native-safe-area-context';
import { parseChord } from '@/domain/music/chord-parser';
import { ActionButton } from '@/shared/components/ActionButton';
import { parseAnnotatedChord, serializeAnnotatedChord } from '@/domain/music/chord-annotations';

interface ChordKeypadProps {
  word: string; start: number; initialChord: string | null;
  onApply: (offset: number, chord: string | null) => void;
  onClose: () => void;
}

export function ChordKeypad({ word, start, initialChord, onApply, onClose }: ChordKeypadProps) {
  const annotated = initialChord ? parseAnnotatedChord(initialChord) : null;
  const parsed = annotated ? parseChord(annotated.chord) : null;
  const [beats, setBeats] = useState(annotated?.beats?.toString() ?? '');
  const [hits, setHits] = useState(annotated?.hits?.toString() ?? '');
  const [note, setNote] = useState(annotated?.annotation ?? '');
  const [alternative, setAlternative] = useState(annotated?.alternative ?? '');
  const [root, setRoot] = useState(parsed?.root[0] ?? 'C');
  const [accidental, setAccidental] = useState(parsed?.root.slice(1) ?? '');
  const [suffix, setSuffix] = useState(parsed?.suffix ?? '');
  const [bass, setBass] = useState<string | null>(parsed?.bass ?? null);
  const [offset, setOffset] = useState(0);
  const chord = root + accidental + suffix + (bass ? '/' + bass : '');
  const apply = () => {
    try {
      if ((beats && !/^\d+$/.test(beats)) || (hits && !/^\d+$/.test(hits))) throw new Error('Invalid count');
      onApply(start + offset, serializeAnnotatedChord({ chord, ...(beats ? { beats: Number(beats) } : {}),
        ...(hits ? { hits: Number(hits) } : {}), ...(note.trim() ? { annotation: note.trim() } : {}),
        ...(alternative.trim() ? { alternative: alternative.trim() } : {}) }));
    } catch { Alert.alert('Revisa la indicación', 'Los tiempos y golpes deben estar entre 1 y 64. Usa un acorde americano válido como alternativa y evita corchetes, llaves o barras verticales en la indicación.'); }
  };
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
      <KeyboardFormScrollView>
        <Text accessibilityRole="header" className="mb-3 font-newsreader-semibold text-[24px] text-ink">Colocar acorde: {chord}</Text>
        <Text className="mb-2 font-figtree text-[13px] text-mute">{word ? 'Toca la letra donde empieza el acorde o la sílaba.' : 'Acorde independiente: puedes indicar duración, golpes y cómo tocarlo.'}</Text>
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
          <Text className="font-figtree text-mute">Opcional: tiempos de duración y número total de golpes (4 muestra xxxx).</Text>
          <TextInput accessibilityLabel="Tiempos del acorde" placeholder="Tiempos (opcional)" placeholderTextColor="#8C877C" keyboardType="number-pad" value={beats} onChangeText={setBeats} maxLength={2} className="rounded-xl border border-line p-3 font-figtree text-ink" />
          <TextInput accessibilityLabel="Golpes del acorde" placeholder="Golpes, por ejemplo 4" placeholderTextColor="#8C877C" keyboardType="number-pad" value={hits} onChangeText={setHits} maxLength={2} className="rounded-xl border border-line p-3 font-figtree text-ink" />
          <TextInput accessibilityLabel="Indicación del acorde" placeholder="Indicación: corte, dejar sonar…" placeholderTextColor="#8C877C" value={note} onChangeText={setNote} maxLength={120} className="rounded-xl border border-line p-3 font-figtree text-ink" />
          <TextInput accessibilityLabel="Acorde alternativo" placeholder="Alternativa: B7 (opcional)" placeholderTextColor="#8C877C" value={alternative} onChangeText={setAlternative} maxLength={20} autoCapitalize="none" className="rounded-xl border border-line p-3 font-figtree text-ink" />
          <ActionButton label={`Aplicar ${chord}`} onPress={apply} />
          <ActionButton label="Quitar acorde en esta posición" secondary onPress={() => onApply(start + offset, null)} />
          <ActionButton label="Cancelar" secondary onPress={onClose} />
        </View>
      </KeyboardFormScrollView>
    </SafeAreaView></View>
  </Modal>;
}
