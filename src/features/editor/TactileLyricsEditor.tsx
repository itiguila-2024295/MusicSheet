import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { lyricAnchors, setChordAt } from '@/domain/editor/chordpro-editing';
import type { LyricAnchor } from '@/domain/editor/chordpro-editing';
import { ChordKeypad } from './ChordKeypad';

export function TactileLyricsEditor({ source, onChange }: { source: string; onChange: (value: string) => void }) {
  const [selected, setSelected] = useState<LyricAnchor | null>(null);
  const lines = Array.from(source.matchAll(/^[^\n]*/gm), (match) => ({ line: match[0], base: match.index }));
  return <View className="gap-3">
    <Text className="font-figtree text-[13px] text-mute">Toca una palabra para colocar o cambiar un acorde. Puedes elegir cualquier sílaba dentro de ella.</Text>
    {lines.map(({ line, base }, index) => {
      if (/^\s*\{/.test(line)) return <Text key={index} className="font-figtree-semibold text-[12px] text-mute">{line}</Text>;
      const anchors = lyricAnchors(line);
      return <View key={index} className="min-h-[24px] flex-row flex-wrap gap-x-1">
        {anchors.map((anchor) => {
          const chord = /\[([^\]]+)\]$/.exec(source.slice(0, base + anchor.start))?.[1];
          return <Pressable key={anchor.start} accessibilityRole="button" accessibilityLabel={`Editar acorde de ${anchor.text}`}
            onPress={() => setSelected({ ...anchor, start: base + anchor.start, end: base + anchor.end })} className="min-h-[48px] justify-end rounded-lg px-1 py-1">
            <Text className="font-figtree-semibold text-[13px] text-acc">{chord ?? ' '}</Text>
            <Text className="font-figtree text-[16px] text-ink">{anchor.text}</Text>
          </Pressable>;
        })}
      </View>;
    })}
    {selected && <ChordKeypad key={selected.start} word={selected.text} start={selected.start}
      initialChord={/\[([^\]]+)\]$/.exec(source.slice(0, selected.start))?.[1] ?? null}
      onClose={() => setSelected(null)} onApply={(offset, chord) => { onChange(setChordAt(source, offset, chord)); setSelected(null); }} />}
  </View>;
}
