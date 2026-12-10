import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { exportBackup, prepareBackupImport, applyBackupImport, type BackupImportPlan } from '@/data/backup/backup-service';
import { SongImportReview } from '@/features/sharing/SongImportReview';
import { ActionButton } from '@/shared/components/ActionButton';

export function BackupControls() {
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<BackupImportPlan | null>(null);
  const lock = useRef(false);
  const run = async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await action(); } catch { Alert.alert('No se pudo completar', 'Revisa que sea una copia JSON de ChartBook válida e inténtalo de nuevo.'); }
    finally { lock.current = false; setBusy(false); }
  };
  const exportFile = async () => {
    if (!await Sharing.isAvailableAsync()) { Alert.alert('Compartir no disponible', 'Este dispositivo no permite exportar archivos desde aquí.'); return; }
    const file = new File(Paths.cache, `chartbook-${Date.now()}.json`);
    try {
      file.create(); file.write(exportBackup());
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Guardar copia de ChartBook' });
      // The receiving app may still be reading the shared URI after the chooser closes.
      // Leave successful exports in the OS-managed cache instead of revoking access early.
    } catch (error) {
      if (file.exists && file.uri.startsWith(Paths.cache.uri)) file.delete();
      throw error;
    }
  };
  const importFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'], copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const file = new File(asset.uri);
    try {
      if (file.size > 25 * 1024 * 1024) throw new Error('Backup too large');
      setPlan(prepareBackupImport(await file.text()));
    } finally { if (file.exists && file.uri.startsWith(Paths.cache.uri)) file.delete(); }
  };
  return <View className="mt-8 gap-3">
    <Text className="font-figtree-semibold text-[15px] text-ink">Copias de seguridad</Text>
    <Text className="font-figtree text-[13px] text-mute">Exporta cifrados y setlists. Las partituras se comparten por separado desde cada canción con «Compartir canción completa (ZIP)». Al importar JSON puedes revisar las canciones repetidas. Los setlists se añaden como copias nuevas.</Text>
    <ActionButton label="Exportar copia JSON" secondary disabled={busy} onPress={() => { void run(exportFile); }} />
    <ActionButton label="Importar copia JSON" secondary disabled={busy} onPress={() => { void run(importFile); }} />
    {plan && <SongImportReview rows={plan.rows} onClose={() => setPlan(null)} onSaved={() => setPlan(null)}
      description={`Copia completa: ${plan.backup.songs.length} ${plan.backup.songs.length === 1 ? 'canción' : 'canciones'} y ${plan.backup.setlists.length} ${plan.backup.setlists.length === 1 ? 'setlist' : 'setlists'}. Los duplicados se conservan por defecto y los setlists importados usarán la primera coincidencia existente. Si omites una canción nueva, también se omitirá de los setlists importados. Los setlists se añadirán como copias nuevas.`}
      onApply={(choices) => {
        const result = applyBackupImport(plan, choices);
        return `${result.songs} ${result.songs === 1 ? 'canción añadida' : 'canciones añadidas'} · ${result.replaced} ${result.replaced === 1 ? 'reemplazada' : 'reemplazadas'} · ${result.kept} ${result.kept === 1 ? 'conservada u omitida' : 'conservadas u omitidas'}.\n${result.setlists} ${result.setlists === 1 ? 'setlist añadido' : 'setlists añadidos'}.${result.skippedItems ? `\n${result.skippedItems} ${result.skippedItems === 1 ? 'entrada omitida' : 'entradas omitidas'} porque no se importó su canción.` : ''}`;
      }} />}
  </View>;
}
