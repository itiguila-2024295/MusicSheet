import { z } from 'zod';
import { songDraftSchema } from './song-schema';
import { backupSchema } from './backup-schema';
export const songPackageSchema = z.object({ kind: z.literal('cancionero-songs'), version: z.literal(1), exportedAt: z.number().int().nonnegative(), songs: z.array(songDraftSchema).min(1).max(500) });
export function parseSongPackage(text: string) {
  if (text.length > 25 * 1024 * 1024) throw new Error('Song package too large');
  const value: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
  const packet = songPackageSchema.safeParse(value);
  if (packet.success) return packet.data.songs;
  // A complete legacy backup may also be opened here; only songs are imported.
  const backup = backupSchema.parse(value);
  return z.array(songDraftSchema).min(1).max(500).parse(backup.songs);
}
