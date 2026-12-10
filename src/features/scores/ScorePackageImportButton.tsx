import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { readScorePackage, importScorePackage } from '@/data/backup/score-transfer';
import { SCORE_PACKAGE_LIMIT } from '@/data/validation/score-package-schema';
import { ActionButton } from '@/shared/components/ActionButton';
import { AppAlert as Alert } from '@/shared/components/app-dialog-store';

export function ScorePackageImportButton() {
  const [busy, setBusy] = useState(false); const lock = useRef(false); const router = useRouter();
  const open = async () => {
    if (lock.current) return; lock.current = true; setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/zip', 'application/x-zip-compressed'], copyToCacheDirectory: true });
      if (result.canceled || !result.assets[0]) return;
      const file = new File(result.assets[0].uri);
      try {
        if (file.size > SCORE_PACKAGE_LIMIT) throw new Error('Package too large');
        const prepared = readScorePackage(await file.bytes());
        Alert.alert('Importar canción completa', `“${prepared.manifest.song.title}” con ${prepared.documents.length} partituras. Se añadirá como una canción nueva; si ya existe, se conservarán ambas.`, [
          { text: 'Cancelar', style: 'cancel' }, { text: 'Importar', onPress: () => {
            if (lock.current) return; lock.current = true; setBusy(true);
            try { const songId = importScorePackage(prepared); router.push({ pathname: '/scores/[songId]', params: { songId } }); }
            catch { Alert.alert('No se pudo importar', 'No se guardó la canción. Revisa el espacio disponible.'); }
            finally { lock.current = false; setBusy(false); }
          } },
        ]);
      } finally { if (file.exists && file.uri.startsWith(Paths.cache.uri)) file.delete(); }
    } catch { Alert.alert('Paquete inválido', 'Selecciona un ZIP de canción completa exportado por Cancionero, de hasta 40 MB.'); }
    finally { lock.current = false; setBusy(false); }
  };
  return <ActionButton label="Importar canción completa (ZIP)" secondary disabled={busy} onPress={() => { void open(); }} />;
}
