import { useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { exportBackup, importBackup } from '@/data/backup/backup-service';
import { backupSchema } from '@/data/validation/backup-schema';
import { ActionButton } from '@/shared/components/ActionButton';

export function BackupControls() {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const run = async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await action(); } catch { Alert.alert('No se pudo completar', 'Revisa que sea una copia JSON de Cancionero válida e inténtalo de nuevo.'); }
    finally { lock.current = false; setBusy(false); }
  };
  const exportFile = async () => {
    if (!await Sharing.isAvailableAsync()) { Alert.alert('Compartir no disponible', 'Este dispositivo no permite exportar archivos desde aquí.'); return; }
    const file = new File(Paths.cache, `cancionero-${Date.now()}.json`);
    try {
      file.create(); file.write(exportBackup());
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Guardar copia de Cancionero' });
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
      const text = await file.text();
      const value = backupSchema.parse(JSON.parse(text) as unknown);
      await new Promise<void>((resolve) => Alert.alert('Importar copia', `Se añadirán ${value.songs.length} canciones y ${value.setlists.length} setlists. No se reemplazará tu repertorio actual.`, [
        { text: 'Cancelar', style: 'cancel', onPress: resolve },
        { text: 'Importar', onPress: () => {
          try { const added = importBackup(text); Alert.alert('Copia importada', `${added.songs} canciones y ${added.setlists} setlists añadidos.`); }
          catch { Alert.alert('No se pudo importar', 'No se guardaron cambios. Revisa el archivo.'); }
          resolve();
        } },
      ], { cancelable: false }));
    } finally { if (file.exists && file.uri.startsWith(Paths.cache.uri)) file.delete(); }
  };
  return <View className="mt-8 gap-3">
    <Text className="font-figtree-semibold text-[15px] text-ink">Copias de seguridad</Text>
    <Text className="font-figtree text-[13px] text-mute">Exporta canciones y setlists. Las importaciones se añaden como copias nuevas.</Text>
    <ActionButton label="Exportar copia JSON" secondary disabled={busy} onPress={() => { void run(exportFile); }} />
    <ActionButton label="Importar copia JSON" secondary disabled={busy} onPress={() => { void run(importFile); }} />
  </View>;
}
