import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useRef, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { parseSongPackage } from '@/data/validation/song-package-schema';
import { songRepository } from '@/data/repositories/sqlite-song-repository';
import { buildSongImportPlan, type SongImportRow } from '@/domain/songs/import-plan';

export function useSongImport() {
  const [rows, setRows] = useState<SongImportRow[] | null>(null); const [busy, setBusy] = useState(false); const lock = useRef(false);
  const open = async () => {
    if (lock.current) return; lock.current = true; setBusy(true);
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'], multiple: false, copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets[0]) return;
      const file = new File(picked.assets[0].uri);
      try {
        if (file.size > 25 * 1024 * 1024) throw new Error('File too large');
        const incoming = parseSongPackage(await file.text());
        const existing = await songRepository.list({ text: '', filter: 'all' });
        setRows(buildSongImportPlan(incoming, existing));
      } finally { if (file.exists && file.uri.startsWith(Paths.cache.uri)) await file.delete(); }
    } catch { Alert.alert('No se pudo abrir el archivo', 'Selecciona un JSON válido de Cancionero, de hasta 25 MB y 500 canciones. No se guardaron cambios.'); }
    finally { lock.current = false; setBusy(false); }
  };
  return { rows, close: () => setRows(null), busy, open };
}
