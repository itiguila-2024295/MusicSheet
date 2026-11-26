import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { lyricAnchors, moveChordTo, reorderInstrumentalChord, setChordAt } from '@/domain/editor/chordpro-editing';
import { parseAnnotatedChord, chordLabel } from '@/domain/music/chord-annotations';
import { ActionButton } from '@/shared/components/ActionButton';
import { MusicTools } from './MusicTools';
import type { LyricAnchor } from '@/domain/editor/chordpro-editing';
import { ChordKeypad } from './ChordKeypad';

export function TactileLyricsEditor({ source, onChange }: { source: string; onChange: (value: string) => void }) {
  const [selected, setSelected] = useState<LyricAnchor | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [toolsVisible, setToolsVisible] = useState(false);
  const [repeatStart, setRepeatStart] = useState<number | null>(null);
  const [repeatCount, setRepeatCount] = useState('2');
  const [token, setToken] = useState<{ start: number; end: number; symbol: string } | null>(null);
  const [moving, setMoving] = useState<{ start: number; end: number } | null>(null);
  const lines = Array.from(source.matchAll(/^[^\n]*/gm), (match) => ({ line: match[0], base: match.index }));
  return <View className="gap-3">
    <Text className="font-figtree text-[13px] text-mute">Toca una palabra para colocar o cambiar un acorde. Puedes elegir cualquier sílaba dentro de ella.</Text>
    <ActionButton label={toolsVisible ? 'Ocultar herramientas musicales' : 'Secciones y anotaciones'} secondary onPress={() => setToolsVisible((value) => !value)} />
    {moving && <View className="gap-2"><Text className="font-figtree text-acc">Toca la palabra de destino para mover el acorde.</Text><ActionButton label="Cancelar movimiento" secondary onPress={() => setMoving(null)} /></View>}
    {lines.map(({ line, base }, index) => {
      const anchors = lyricAnchors(line);
      return <View key={index} className={`gap-2 rounded-lg border p-2 ${index === lineIndex ? 'border-acc' : 'border-line'}`}>
        <View className="flex-row flex-wrap gap-2"><ActionButton label={`Seleccionar línea ${index + 1}`} secondary onPress={() => { setLineIndex(index); setToolsVisible(true); }} />
          {toolsVisible && index === lineIndex && <ActionButton label="Eliminar línea" secondary onPress={() => Alert.alert('Eliminar línea', 'Se quitará esta línea con sus acordes e indicaciones.', [{ text: 'Cancelar' }, { text: 'Eliminar', style: 'destructive', onPress: () => { onChange(lines.filter((_, current) => current !== index).map((value) => value.line).join('\n')); setMoving(null); setLineIndex(0); setRepeatStart(null); } }])} />}</View>
        {toolsVisible && index === Math.min(lineIndex, lines.length - 1) && <MusicTools source={source} line={index} first={repeatStart} setFirst={setRepeatStart} count={repeatCount} setCount={setRepeatCount} onChange={(value) => { setMoving(null); onChange(value); }} />}
        {/^(\s*\{)/.test(line) && <Text className="font-figtree-semibold text-mute">{line.replace(/^\s*\{(?:comment|c):\s*(.*?)\}\s*$/, '$1').replace(/^\s*\{start_of_repeat:\s*(\d+)\}\s*$/, 'Repetir ×$1').replace(/^\s*\{end_of_repeat\}\s*$/, 'Fin de repetición')}</Text>}
        <View className="flex-row flex-wrap gap-2">{Array.from(line.matchAll(/\[([^\]\n]*)\]/g), (match, chordIndex) => {
          const value = parseAnnotatedChord(match[1] ?? ''); if (!value) return null;
          const current = { start: base + match.index, end: base + match.index + match[0].length, symbol: match[1]! };
          return <View key={match.index} className="gap-1"><ActionButton label={`Editar ${chordLabel({ ...value, lyric: '' }, true)}`} secondary onPress={() => setToken(current)} />
            {toolsVisible && index === lineIndex && <ActionButton label={`Mover ${value.chord}`} secondary onPress={() => setMoving(current)} />}
            {toolsVisible && index === lineIndex && !anchors.length && <View className="flex-row gap-1"><ActionButton label="←" secondary disabled={chordIndex === 0} onPress={() => { onChange(reorderInstrumentalChord(source, index, chordIndex, -1)); setMoving(null); }} /><ActionButton label="→" secondary disabled={chordIndex === Array.from(line.matchAll(/\[/g)).length - 1} onPress={() => { onChange(reorderInstrumentalChord(source, index, chordIndex, 1)); setMoving(null); }} /></View>}
          </View>;
        })}</View>
        <View className="min-h-[24px] flex-row flex-wrap gap-x-1">
        {anchors.map((anchor) => {
          const chord = /\[([^\]]+)\]$/.exec(source.slice(0, base + anchor.start))?.[1];
          return <Pressable key={anchor.start} accessibilityRole="button" accessibilityLabel={`Editar acorde de ${anchor.text}`}
            onPress={() => {
              if (moving) { onChange(moveChordTo(source, moving.start, moving.end, base + anchor.start)); setMoving(null); }
              else setSelected({ ...anchor, start: base + anchor.start, end: base + anchor.end });
            }} className="min-h-[48px] justify-end rounded-lg px-1 py-1">
            <Text className="font-figtree-semibold text-[13px] text-acc">{chord ? chordLabel({ ...(parseAnnotatedChord(chord) ?? { chord }), lyric: '' }, true) : ' '}</Text>
            <Text className="font-figtree text-[16px] text-ink">{anchor.text}</Text>
          </Pressable>;
        })}
      </View></View>;
    })}
    {selected && <ChordKeypad key={selected.start} word={selected.text} start={selected.start}
      initialChord={/\[([^\]]+)\]$/.exec(source.slice(0, selected.start))?.[1] ?? null}
      onClose={() => setSelected(null)} onApply={(offset, chord) => {
        const previous = /\[([^\]]+)\]$/.exec(source.slice(0, selected.start));
        if (previous && parseAnnotatedChord(previous[1] ?? '') && offset !== selected.start) {
          const stripped = source.slice(0, previous.index) + source.slice(selected.start);
          onChange(setChordAt(stripped, offset - (selected.start - previous.index), chord));
        } else onChange(setChordAt(source, offset, chord));
        setSelected(null); setMoving(null);
      }} />}
    {token && <ChordKeypad key={`token-${token.start}`} word="" start={0} initialChord={token.symbol} onClose={() => setToken(null)} onApply={(_, chord) => {
      onChange(source.slice(0, token.start) + (chord ? `[${chord}]` : '') + source.slice(token.end)); setToken(null); setMoving(null);
    }} />}
  </View>;
}
