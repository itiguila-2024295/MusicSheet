import { File, Paths } from 'expo-file-system';

// Only the two files owned by the retired voice downloader are eligible.
export function cleanupRetiredModel(): void {
  for (const [directory, name] of [[Paths.document, 'whisper-tiny-multilingual.bin'], [Paths.cache, 'whisper-tiny-download.bin']] as const) {
    try {
      const file = new File(directory, name);
      if (file.exists) file.delete();
    } catch { console.warn('[ChartBook] retired-model-cleanup-failed'); }
  }
}
