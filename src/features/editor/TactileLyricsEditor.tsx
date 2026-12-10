import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { reorderInstrumentalChord, setChordAt, type LyricAnchor } from '@/domain/editor/chordpro-editing';
import { destinationChord, moveChordWithinLine, nearestLetter, type ChordToken, type LetterTarget } from '@/domain/editor/chord-movement';
import { parseAnnotatedChord } from '@/domain/music/chord-annotations';
import { metadataDirective, songMetadataLabel } from '@/domain/music/song-metadata';
import { ActionButton } from '@/shared/components/ActionButton';
import { MusicTools } from './MusicTools';
import { ChordKeypad } from './ChordKeypad';
import { MovableChordLine } from './MovableChordLine';

interface MovingChord { token: ChordToken; line: number; source: string }
export function TactileLyricsEditor({ source, onChange, onDraggingChange }: {
  source: string; onChange: (value: string) => void; onDraggingChange?: (value: boolean) => void;
}) {
  const [selected, setSelected] = useState<LyricAnchor | null>(null);
  const [lineIndex, setLineIndex] = useState(0); const [toolsVisible, setToolsVisible] = useState(false);
  const [repeatStart, setRepeatStart] = useState<number | null>(null); const [repeatCount, setRepeatCount] = useState('2');
  const [token, setToken] = useState<ChordToken | null>(null);
  const [moving, setMoving] = useState<MovingChord | null>(null); const movingRef = useRef<MovingChord | null>(null);
  const [preview, setPreview] = useState<LetterTarget | null>(null); const targets = useRef(new Map<number, LetterTarget>());
  const [moveGeneration, setMoveGeneration] = useState(0);
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(null);
  const liveSource = useRef(source);
  useLayoutEffect(() => { liveSource.current = source; }, [source]);
  const lines = Array.from(source.matchAll(/^[^\n]*/gm), (match) => ({ line: match[0], base: match.index }));
  const cancel = () => { movingRef.current = null; setMoving(null); setPreview(null); targets.current.clear(); onDraggingChange?.(false); };
  useEffect(() => { if (movingRef.current && movingRef.current.source !== source) { movingRef.current = null; setMoving(null); setPreview(null); targets.current.clear(); onDraggingChange?.(false); } }, [source, onDraggingChange]);
  useEffect(() => () => onDraggingChange?.(false), [onDraggingChange]);
  const activate = (value: ChordToken, index: number, drag: boolean) => {
    const movement = { token: value, line: index, source };
    targets.current.clear(); movingRef.current = movement; setMoving(movement); setMoveGeneration((value) => value + 1); setPreview(null); onDraggingChange?.(drag);
  };
  const choose = (offset: number) => {
    const movement = movingRef.current; if (!movement) return;
    cancel();
    const apply = (collision: 'keep' | 'replace') => {
      if (liveSource.current !== movement.source) { Alert.alert('La canción cambió', 'Selecciona el acorde de nuevo.'); return; }
      try {
        const after = moveChordWithinLine(movement.source, movement.token, offset, collision);
        if (after !== movement.source) { setUndo({ before: movement.source, after }); onChange(after); }
      } catch { Alert.alert('No se movió el acorde', 'Elige una letra de la misma línea.'); }
    };
    const existing = destinationChord(movement.source, movement.token, offset);
    if (existing) Alert.alert('Ya hay un acorde en este punto', 'Puedes conservar ambos o reemplazar el acorde de destino.', [
      { text: 'Cancelar', style: 'cancel' }, { text: 'Conservar ambos', onPress: () => apply('keep') }, { text: 'Reemplazar', onPress: () => apply('replace') },
    ]); else apply('keep');
  };
  const drag = (x: number, y: number) => {
    const next = nearestLetter([...targets.current.values()], x, y);
    setPreview((previous) => previous?.offset === next?.offset ? previous : next);
  };
  const drop = (x: number, y: number) => {
    const target = nearestLetter([...targets.current.values()], x, y);
    if (target) choose(target.offset); else cancel();
  };
  return <View className="gap-3">
    <Text className="font-figtree text-[13px] text-mute">Toca un acorde para editarlo. Mantén presionado para arrastrarlo a una letra de la misma línea; si sueltas sin arrastrar, puedes tocar el destino. El punto · indica que hay tiempos u otras indicaciones.</Text>
    <ActionButton label={toolsVisible ? 'Ocultar herramientas musicales' : 'Secciones y anotaciones'} secondary onPress={() => setToolsVisible((value) => !value)} />
    {undo && undo.after === source && <ActionButton label="Deshacer movimiento" secondary onPress={() => { cancel(); onChange(undo.before); setUndo(null); }} />}
    {lines.map(({ line, base }, index) => {
      const directive = /^\s*\{/.test(line);
      const metadataMatch = /^\s*\{(time|tempo|year):\s*(.*?)\}\s*$/i.exec(line);
      const metadata = metadataMatch ? metadataDirective(metadataMatch[1]!.toLowerCase(), metadataMatch[2]!) : null;
      const tokens = Array.from(line.matchAll(/\[([^\]\n]*)\]/g));
      return <View key={index} className={`gap-2 rounded-lg border p-2 ${moving?.line === index || index === lineIndex ? 'border-acc' : 'border-line'}`}>
        {moving?.line === index && <View className="absolute left-2 right-2 top-2 z-20 flex-row items-center gap-2 rounded-lg bg-accsoft px-2"><Text numberOfLines={2} accessibilityLiveRegion="polite" className="flex-1 font-figtree-semibold text-[12px] text-ink">{preview ? `Colocar ${parseAnnotatedChord(moving.token.symbol)?.chord ?? ''} antes de «${preview.text}»` : 'Arrastra hasta una letra o toca el destino.'}</Text><ActionButton label="Cancelar movimiento" secondary onPress={cancel} /></View>}
        <View className="flex-row flex-wrap gap-2"><ActionButton label={`Seleccionar línea ${index + 1}`} secondary onPress={() => { cancel(); setLineIndex(index); setToolsVisible(true); }} />
          {toolsVisible && index === lineIndex && <ActionButton label="Eliminar línea" secondary onPress={() => Alert.alert('Eliminar línea', 'Se quitará esta línea con sus acordes e indicaciones.', [{ text: 'Cancelar' }, { text: 'Eliminar', style: 'destructive', onPress: () => { cancel(); onChange(lines.filter((_, current) => current !== index).map((value) => value.line).join('\n')); setLineIndex(0); setRepeatStart(null); } }])} />}</View>
        {toolsVisible && index === Math.min(lineIndex, lines.length - 1) && <MusicTools source={source} line={index} first={repeatStart} setFirst={setRepeatStart} count={repeatCount} setCount={setRepeatCount} onChange={(value) => { cancel(); onChange(value); }} />}
        {directive ? <Text className="font-figtree-semibold text-mute">{metadata ? songMetadataLabel({ [metadata.field]: metadata.value }) : line.replace(/^\s*\{(?:comment|c):\s*(.*?)\}\s*$/, '$1').replace(/^\s*\{start_of_repeat:\s*(\d+)\}\s*$/, 'Repetir ×$1').replace(/^\s*\{end_of_repeat\}\s*$/, 'Fin de repetición')}</Text> :
          <MovableChordLine line={line} base={base} generation={moveGeneration} moving={moving?.line === index ? moving.token : null} preview={moving?.line === index ? preview : null}
            onWord={(anchor) => { if (movingRef.current) Alert.alert('Elige la misma línea', 'El movimiento conserva la línea original del acorde.'); else setSelected(anchor); }}
            onEdit={(value) => { cancel(); setToken(value); }} onActivate={(value) => activate(value, index, true)} onSelect={(value) => activate(value, index, false)}
            onMove={drag} onDrop={drop} onCancel={cancel} onTarget={(target) => { if (movingRef.current?.line === index && movingRef.current.source === source) targets.current.set(target.offset, target); }} onChoose={choose} />}
        {toolsVisible && index === lineIndex && <View className="flex-row flex-wrap gap-2">{tokens.map((match, chordIndex) => {
          const value = parseAnnotatedChord(match[1] ?? ''); if (!value) return null;
          const current = { start: base + match.index, end: base + match.index + match[0].length, symbol: match[1]! };
          return <View key={match.index} className="gap-1"><ActionButton label={`Mover ${value.chord}`} secondary onPress={() => activate(current, index, false)} />
            {!line.replace(/\[[^\]\n]*\]/g, '').trim() && <View className="flex-row gap-1"><ActionButton label="←" secondary disabled={chordIndex === 0} onPress={() => { cancel(); onChange(reorderInstrumentalChord(source, index, chordIndex, -1)); }} /><ActionButton label="→" secondary disabled={chordIndex === tokens.length - 1} onPress={() => { cancel(); onChange(reorderInstrumentalChord(source, index, chordIndex, 1)); }} /></View>}
          </View>;
        })}</View>}
      </View>;
    })}
    {selected && <ChordKeypad key={selected.start} word={selected.text} start={selected.start}
      initialChord={/\[([^\]]+)\]$/.exec(source.slice(0, selected.start))?.[1] ?? null}
      onClose={() => setSelected(null)} onApply={(offset, chord) => {
        const previous = /\[([^\]]+)\]$/.exec(source.slice(0, selected.start));
        if (previous && parseAnnotatedChord(previous[1] ?? '') && offset !== selected.start) {
          const stripped = source.slice(0, previous.index) + source.slice(selected.start);
          onChange(setChordAt(stripped, offset - (selected.start - previous.index), chord));
        } else onChange(setChordAt(source, offset, chord));
        setSelected(null); cancel();
      }} />}
    {token && <ChordKeypad key={`token-${token.start}`} word="" start={0} initialChord={token.symbol} onClose={() => setToken(null)} onApply={(_, chord) => {
      onChange(source.slice(0, token.start) + (chord ? `[${chord}]` : '') + source.slice(token.end)); setToken(null); cancel();
    }} />}
  </View>;
}
