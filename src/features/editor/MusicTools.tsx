import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { appendInstrumentalChord, insertMusicLine, wrapRepeat } from '@/domain/editor/chordpro-editing';
import { ActionButton } from '@/shared/components/ActionButton';
import { ChordKeypad } from './ChordKeypad';

export function MusicTools({ source, line, onChange, first, setFirst, count, setCount }: {
  source: string; line: number; onChange: (value: string) => void;
  first: number | null; setFirst: (value: number | null) => void; count: string; setCount: (value: string) => void;
}) {
  const [note, setNote] = useState('');
  const [instrumental, setInstrumental] = useState(false);
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(null);
  const apply = (next: string) => { setUndo({ before: source, after: next }); onChange(next); };
  return <View className="gap-2 rounded-xl border border-line bg-surf p-3">
    <Text className="font-figtree-semibold text-ink">Insertar antes de la línea {line + 1}</Text>
    <Text className="font-figtree text-mute">Toca «Seleccionar línea» donde quieras insertar. Para una repetición, marca la primera y después selecciona la última.</Text>
    <View className="flex-row flex-wrap gap-2">{['Intro', 'Verso', 'Coro', 'Puente', 'Interludio', 'Final'].map((title) => <ActionButton key={title} label={title} secondary onPress={() => { apply(insertMusicLine(source, line, `{comment: ${title}}`)); setFirst(null); }} />)}</View>
    <ActionButton label="Insertar acorde sin letra" secondary onPress={() => setInstrumental(true)} />
    <TextInput accessibilityLabel="Anotación de la canción" placeholder="Indicación: solo, pausa, corte…" placeholderTextColor="#8C877C" value={note} maxLength={120} onChangeText={setNote} className="rounded-xl border border-line p-3 font-figtree text-ink" />
    <ActionButton label="Insertar anotación" secondary disabled={!note.trim()} onPress={() => {
      if (/[{}\r\n]/.test(note)) { Alert.alert('Revisa la anotación', 'Usa texto sin llaves ni saltos de línea.'); return; }
      apply(insertMusicLine(source, line, `{comment: ${note.trim()}}`)); setFirst(null); setNote('');
    }} />
    <View className="flex-row flex-wrap items-center gap-2">
      <TextInput accessibilityLabel="Veces del bloque repetido" value={count} onChangeText={setCount} maxLength={2} keyboardType="number-pad" className="min-w-[60px] rounded-lg border border-line p-3 font-figtree text-ink" />
      <ActionButton label={first === null ? 'Marcar inicio de repetición' : `Cerrar repetición: líneas ${first + 1}–${line + 1}`} secondary onPress={() => {
        if (first === null) { setFirst(line); return; }
        try { apply(wrapRepeat(source, first, line, Number(count))); setFirst(null); }
        catch { Alert.alert('Revisa la repetición', 'Selecciona una última línea posterior al inicio y una cantidad entre 2 y 64.'); }
      }} />
      {first !== null && <ActionButton label="Cancelar selección" secondary onPress={() => setFirst(null)} />}
    </View>
    {undo !== null && undo.after === source && <ActionButton label="Deshacer última inserción" secondary onPress={() => { onChange(undo.before); setUndo(null); setFirst(null); }} />}
    {instrumental && <ChordKeypad word="" start={0} initialChord={null} onClose={() => setInstrumental(false)} onApply={(_, chord) => {
      if (chord) apply(appendInstrumentalChord(source, line, chord)); setInstrumental(false); setFirst(null);
    }} />}
  </View>;
}
