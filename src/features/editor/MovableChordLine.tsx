import { useRef, type ComponentRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { editableCells, type ChordToken, type LetterTarget } from '@/domain/editor/chord-movement';
import { chordLabel, parseAnnotatedChord } from '@/domain/music/chord-annotations';
import { ChordHandle } from './ChordHandle';
import { ActionButton } from '@/shared/components/ActionButton';
import type { LyricAnchor } from '@/domain/editor/chordpro-editing';

export function MovableChordLine({ line, base, generation, moving, preview, onWord, onEdit, onActivate, onSelect, onMove, onDrop, onCancel, onTarget, onChoose }: {
  line: string; base: number; generation: number; moving: ChordToken | null; preview: LetterTarget | null;
  onWord: (anchor: LyricAnchor) => void; onEdit: (token: ChordToken) => void;
  onActivate: (token: ChordToken) => void; onSelect: (token: ChordToken) => void; onMove: (x: number, y: number) => void; onDrop: (x: number, y: number) => void; onCancel: () => void;
  onTarget: (target: LetterTarget) => void; onChoose: (offset: number) => void;
}) {
  const cells = editableCells(line, base);
  return <View className="flex-row flex-wrap items-end">
    {cells.map((cell, index) => {
      const value = cell.token ? parseAnnotatedChord(cell.token.symbol) : null;
      const displayLabel = value ? `${value.chord}${value.hits ? value.hits <= 8 ? 'x'.repeat(value.hits) : ` (${value.hits} golpes)` : ''}${value.beats || value.annotation || value.alternative ? ' ·' : ''}` : '';
      return <View key={`${cell.start}-${index}`} className="max-w-full">
      {cell.token ? <ChordHandle label={chordLabel({ ...value!, lyric: '' }, true)} displayLabel={displayLabel} active={moving?.start === cell.token.start}
        onEdit={() => onEdit(cell.token!)} onActivate={() => onActivate(cell.token!)} onSelect={() => onSelect(cell.token!)} onMove={onMove} onDrop={onDrop} onCancel={onCancel} /> : <View className="h-[44px]" />}
      {moving ? <View className="min-h-[32px] flex-row items-center">{Array.from(cell.text.matchAll(/\P{M}\p{M}*|\p{M}+/gu), (match) =>
        <Letter key={`${generation}-${match.index}`} text={match[0]} offset={cell.start + match.index} selected={preview?.offset === cell.start + match.index} onTarget={onTarget} onChoose={onChoose} />)}</View> :
        <Pressable accessibilityRole="button" accessibilityLabel={`Editar acorde de ${cell.text.trim() || 'espacio'}`} disabled={!cell.text.trim()} onPress={() => onWord({ start: cell.start, end: cell.start + cell.text.trimEnd().length, text: cell.text.trimEnd() })} className="min-h-[32px] justify-center">
          <Text className="font-figtree text-[16px] leading-7 text-ink">{cell.text || ' '}</Text>
        </Pressable>}
    </View>;
    })}
    {moving && <View className="mt-2 w-full"><ActionButton label="Colocar al final de la línea" secondary onPress={() => onChoose(base + line.length)} /></View>}
  </View>;
}
function Letter({ text, offset, selected, onTarget, onChoose }: { text: string; offset: number; selected: boolean; onTarget: (target: LetterTarget) => void; onChoose: (offset: number) => void }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const measure = () => ref.current?.measureInWindow((x, y, width, height) => { if (width && height && text.trim()) onTarget({ offset, text, x, y, width, height }); });
  return <View ref={ref} collapsable={false} onLayout={measure}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Colocar antes de ${text}`} onPress={() => onChoose(offset)} className={selected ? 'bg-accsoft' : ''}>
      {selected && <View pointerEvents="none" className="absolute bottom-0 left-0 top-0 w-[2px] bg-acc" />}
      <Text className="font-figtree text-[16px] leading-7 text-ink">{text}</Text>
    </Pressable>
  </View>;
}
