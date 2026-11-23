import { randomUUID } from 'expo-crypto';
import { extractLyrics } from '@/domain/music/chordpro-parser';
import { database } from '../database/client';
import { songs, setlistItems, setlists } from '../database/schema';
import { backupSchema } from '../validation/backup-schema';
import { songSchema } from '../validation/song-schema';

export function exportBackup(): string {
  return database.transaction((tx) => {
    const value = backupSchema.parse({ version: 1, exportedAt: Date.now(),
      songs: tx.select().from(songs).all().map((row) => songSchema.parse({ ...row, originalKey: { tonic: row.originalTonic, mode: row.originalMode } })),
      setlists: tx.select().from(setlists).all(),
      items: tx.select().from(setlistItems).all().map((row) => ({ ...row,
        soundingKey: row.soundingTonic === null ? null : { tonic: row.soundingTonic, mode: row.soundingMode } })),
    });
    return JSON.stringify(value, null, 2);
  });
}

/** Append with fresh IDs. Existing repertoire is never overwritten or deleted. */
export function importBackup(text: string): { songs: number; setlists: number } {
  if (text.length > 25 * 1024 * 1024) throw new Error('Backup exceeds size limit');
  const value = backupSchema.parse(JSON.parse(text) as unknown);
  const songIds = new Map(value.songs.map((song) => [song.id, randomUUID()]));
  const listIds = new Map(value.setlists.map((list) => [list.id, randomUUID()]));
  database.transaction((tx) => {
    for (const song of value.songs) {
      tx.insert(songs).values({ id: songIds.get(song.id)!, title: song.title, artist: song.artist, chordPro: song.chordPro,
        lyrics: extractLyrics(song.chordPro), originalTonic: song.originalKey.tonic, originalMode: song.originalKey.mode,
        isFavorite: song.isFavorite, createdAt: song.createdAt, updatedAt: song.updatedAt, lastOpenedAt: song.lastOpenedAt }).run();
    }
    for (const list of value.setlists) tx.insert(setlists).values({ ...list, id: listIds.get(list.id)! }).run();
    for (const item of value.items) tx.insert(setlistItems).values({ id: randomUUID(), setlistId: listIds.get(item.setlistId)!,
      songId: songIds.get(item.songId)!, position: item.position, soundingTonic: item.soundingKey?.tonic ?? null,
      soundingMode: item.soundingKey?.mode ?? null, capoOffset: item.capoOffset }).run();
  });
  return { songs: value.songs.length, setlists: value.setlists.length };
}
