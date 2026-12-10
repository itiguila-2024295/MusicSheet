import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import type { ExportFonts } from '@/domain/songs/export-layout';

let cached: Promise<ExportFonts> | undefined;
export function exportFonts(): Promise<ExportFonts> {
  cached ??= (async () => {
    const assets = await Asset.loadAsync([
      require('@expo-google-fonts/newsreader/600SemiBold/Newsreader_600SemiBold.ttf'),
      require('@expo-google-fonts/figtree/400Regular/Figtree_400Regular.ttf'),
    ]);
    const [title, ui] = await Promise.all(assets.map((asset) => new File(asset.localUri ?? asset.uri).base64()));
    if (!title || !ui) throw new Error('Export fonts unavailable');
    return { title, ui };
  })().catch((error: unknown) => { cached = undefined; throw error; });
  return cached;
}
