import { randomUUID } from 'expo-crypto';
import { database } from '../database/client';
import { setlists, setlistItems } from '../database/schema';
import type { ActiveSession } from '../../domain/setlists/types';

export function saveLiveSession(session: ActiveSession): void {
  const id = randomUUID(); const now = Date.now();
  database.transaction((tx) => {
    tx.insert(setlists).values({ id, name: `${session.name.slice(0, 135)} (sesión)`, createdAt: now, updatedAt: now }).run();
    session.entries.forEach((entry, position) => tx.insert(setlistItems).values({ id: randomUUID(), setlistId: id, songId: entry.song.id, position,
      soundingTonic: entry.item.soundingKey?.tonic ?? null, soundingMode: entry.item.soundingKey?.mode ?? null, capoOffset: entry.item.capoOffset }).run());
  });
}
