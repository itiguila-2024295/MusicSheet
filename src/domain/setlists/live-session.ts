import type { ActiveSession } from './types';
import type { Song } from '../songs/types';
export function insertLiveSong(session: ActiveSession, song: Song, itemId: string, playNow: boolean): ActiveSession {
  if (!itemId || session.entries.some((entry) => entry.item.id === itemId)) throw new Error('Invalid live item ID');
  const index = session.entries.findIndex((entry) => entry.item.id === session.activeItemId);
  if (index < 0) throw new Error('Invalid active item');
  const entries = [...session.entries];
  entries.splice(index + 1, 0, { song: { ...song }, item: { id: itemId, setlistId: session.setlistId, songId: song.id, position: index + 1, soundingKey: null, capoOffset: 0 } });
  return { ...session, activeItemId: playNow ? itemId : session.activeItemId,
    entries: entries.map((entry, position) => ({ ...entry, item: { ...entry.item, position } })) };
}
