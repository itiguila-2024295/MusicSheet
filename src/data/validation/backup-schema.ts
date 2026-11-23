import { z } from 'zod';
import { musicalKeySchema, songSchema } from './song-schema';

const id = z.string().min(1);
const timestamp = z.number().int().nonnegative();
export const backupSchema = z.object({
  version: z.literal(1),
  exportedAt: timestamp,
  songs: z.array(songSchema).max(10000),
  setlists: z.array(z.object({ id, name: z.string().trim().min(1).max(150), createdAt: timestamp, updatedAt: timestamp })).max(1000),
  items: z.array(z.object({ id, setlistId: id, songId: id, position: z.number().int().nonnegative(),
    soundingKey: musicalKeySchema.nullable(), capoOffset: z.number().int().min(0).max(11) })).max(50000),
}).superRefine((backup, context) => {
  const songIds = new Set(backup.songs.map((song) => song.id));
  const listIds = new Set(backup.setlists.map((list) => list.id));
  const itemIds = new Set(backup.items.map((item) => item.id));
  const positions = new Set(backup.items.map((item) => `${item.setlistId}:${item.position}`));
  if (songIds.size !== backup.songs.length || listIds.size !== backup.setlists.length || itemIds.size !== backup.items.length || positions.size !== backup.items.length) {
    context.addIssue({ code: 'custom', message: 'Duplicate IDs or positions' });
  }
  if (backup.items.some((item) => !songIds.has(item.songId) || !listIds.has(item.setlistId))) {
    context.addIssue({ code: 'custom', message: 'Dangling setlist references' });
  }
});
export type Backup = z.infer<typeof backupSchema>;
