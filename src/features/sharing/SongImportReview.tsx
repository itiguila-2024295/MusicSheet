import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { AppModal as Modal } from '@/shared/components/AppDialog';
import { useRef, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { applySongImport } from '@/data/backup/song-transfer';
import { sameSongContent, type SongImportChoice, type SongImportRow } from '@/domain/songs/import-plan';
import { ActionButton } from '@/shared/components/ActionButton';
import { formatKey } from '@/domain/music/notation';

export function SongImportReview({ rows, onClose, onSaved, onApply, description }: {
  rows: readonly SongImportRow[]; onClose: () => void; onSaved: () => void;
  onApply?: (choices: readonly SongImportChoice[]) => string; description?: string;
}) {
  const [choices, setChoices] = useState<SongImportChoice[]>(() => rows.map((row) => ({ action: row.matches.length || row.repeatedInFile ? 'keep' : 'add' })));
  const [expanded, setExpanded] = useState<number | null>(null); const [busy, setBusy] = useState(false); const lock = useRef(false);
  const choose = (index: number, value: SongImportChoice) => setChoices((previous) => previous.map((choice, current) => current === index ? value : choice));
  const replacing = (index: number, id: string) => { const choice = choices[index]; return choice?.action === 'replace' && choice.targetId === id; };
  const save = () => {
    if (lock.current) return; lock.current = true; setBusy(true);
    try {
      let message: string;
      if (onApply) message = onApply(choices);
      else { const result = applySongImport(rows, choices); message = `${result.added} ${result.added === 1 ? 'añadida' : 'añadidas'} · ${result.replaced} ${result.replaced === 1 ? 'reemplazada' : 'reemplazadas'} · ${result.kept} ${result.kept === 1 ? 'conservada' : 'conservadas'}.`; }
      Alert.alert('Importación terminada', message); onSaved();
    }
    catch { Alert.alert('No se guardaron cambios', 'Una canción cambió desde la revisión o se eligió reemplazarla más de una vez. Cierra y vuelve a importar para revisar los conflictos.'); }
    finally { lock.current = false; setBusy(false); }
  };
  return <Modal visible animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}><SafeAreaView className="flex-1 bg-bg">
    <View className="gap-3 p-[18px]"><Text className="font-newsreader-semibold text-[24px] text-ink">Revisar importación</Text>
      <Text className="font-figtree text-mute">{description ?? 'Solo se importarán canciones. Los duplicados se conservan por defecto; reemplazar mantiene sus setlists y favoritas.'}</Text>
      <View className="flex-row gap-2"><ActionButton label="Cancelar" secondary disabled={busy} onPress={onClose} /><ActionButton label="Confirmar importación" disabled={busy} onPress={save} /></View>
    </View>
    <FlatList data={rows} keyExtractor={(_, index) => String(index)} contentContainerStyle={{ padding: 18, paddingBottom: 50 }} renderItem={({ item: row, index }) => <View className="mb-4 gap-2 rounded-xl border border-line bg-surf p-3">
      <Text className="font-figtree-semibold text-ink">{row.draft.title} · {row.draft.artist || 'Sin autor'}</Text>
      <Text className="font-figtree text-mute">Importada: {formatKey(row.draft.originalKey, 'american')} · {row.draft.chordPro.length} caracteres</Text>
      <Text className="font-figtree text-mute">{row.matches.length ? row.matches.some((match) => sameSongContent(match, row.draft)) ? 'Ya existe una copia idéntica.' : 'Ya existe una canción con el mismo título y autor.' : row.repeatedInFile ? 'Esta canción también aparece antes en el archivo.' : 'Canción nueva'}</Text>
      <Text className="font-figtree-semibold text-acc">{choices[index]?.action === 'keep' ? 'Conservar actual / no importar' : choices[index]?.action === 'replace' ? 'Reemplazar seleccionada' : row.matches.length || row.repeatedInFile ? 'Guardar como otra versión' : 'Añadir canción'}</Text>
      <View className="flex-row flex-wrap gap-2"><ActionButton label={row.matches.length || row.repeatedInFile ? 'Conservar actual' : 'No importar'} secondary disabled={busy} onPress={() => choose(index, { action: 'keep' })} />
        <ActionButton label={row.matches.length || row.repeatedInFile ? 'Otra versión' : 'Añadir'} secondary disabled={busy} onPress={() => choose(index, { action: 'add' })} />
        <ActionButton label={expanded === index ? 'Ocultar comparación' : 'Comparar contenido'} secondary onPress={() => setExpanded(expanded === index ? null : index)} />
      </View>
      {row.matches.map((match) => <View key={match.id} className="gap-2 border-t border-line pt-2">
        <Text className="font-figtree text-mute">Actual: {match.title} · {formatKey(match.originalKey, 'american')} · {match.chordPro.length} caracteres</Text>
        <Text className="font-figtree text-mute">{match.isFavorite ? 'Favorita · ' : ''}Modificada: {new Date(match.updatedAt).toLocaleDateString('es')}</Text>
        <ActionButton label={replacing(index, match.id) ? '✓ Reemplazo seleccionado' : 'Reemplazar esta canción'} secondary={!replacing(index, match.id)} disabled={busy} onPress={() => choose(index, { action: 'replace', targetId: match.id })} />
        {expanded === index && <Text selectable className="font-figtree text-ink">{match.chordPro}</Text>}
      </View>)}
      {expanded === index && <><Text className="font-figtree-semibold text-ink">Contenido importado</Text><Text selectable className="font-figtree text-ink">{row.draft.chordPro}</Text></>}
    </View>} />
  </SafeAreaView></Modal>;
}
