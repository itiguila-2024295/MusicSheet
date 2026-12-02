import { and, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { extractLyrics } from '../../domain/music/chordpro-parser';
import type { SongRepository } from '../../domain/songs/repository';
import type { Song, SongDraft, SongQuery } from '../../domain/songs/types';
import { database } from '../database/client';
import { songs, setlists, setlistItems } from '../database/schema';
import { songDraftSchema, songSchema } from '../validation/song-schema';
import { equivalentTonics, sortSongsByTitle } from '../../domain/songs/library-query';
import { buildSearchExpression } from './search-expression';

function toSong(row: typeof songs.$inferSelect): Song {
  return songSchema.parse({ ...row, originalKey: { tonic: row.originalTonic, mode: row.originalMode } });
}

function toColumns(draft: SongDraft) {
  return { title: draft.title, artist: draft.artist, chordPro: draft.chordPro,
    lyrics: extractLyrics(draft.chordPro), originalTonic: draft.originalKey.tonic, originalMode: draft.originalKey.mode };
}

function validateId(id: string): void {
  if (!id.trim()) throw new Error('Song ID must not be empty');
}

export const songRepository: SongRepository = {
  async list(query: SongQuery): Promise<readonly Song[]> {
    const search = buildSearchExpression(query.text);
    if (query.text.trim() && !search) return [];
    const rows = await database.select().from(songs).where(and(
      query.tonic ? inArray(songs.originalTonic, [...equivalentTonics(query.tonic)]) : undefined,
      query.mode ? eq(songs.originalMode, query.mode) : undefined,
      query.filter === 'favorites' ? eq(songs.isFavorite, true) : undefined,
      query.filter === 'recent' ? isNotNull(songs.lastOpenedAt) : undefined,
      search ? sql`${songs.id} IN (SELECT song_id FROM songs_fts WHERE songs_fts MATCH ${search})` : undefined,
    )).orderBy(query.sort === 'created' ? desc(songs.createdAt) : query.sort === 'updated' ? desc(songs.updatedAt) : query.sort === 'opened' || (!query.sort && query.filter === 'recent') ? desc(songs.lastOpenedAt) : songs.createdAt, songs.id);
    const result = rows.map(toSong);
    return query.sort === 'title-asc' || query.sort === 'title-desc' ? sortSongsByTitle(result, query.sort === 'title-desc') : result;
  },
  async get(id) {
    validateId(id);
    const [row] = await database.select().from(songs).where(eq(songs.id, id)).limit(1);
    return row ? toSong(row) : null;
  },
  async create(input: SongDraft) {
    const draft = songDraftSchema.parse(input);
    const now = Date.now();
    const song: Song = { ...draft, id: randomUUID(), isFavorite: false, createdAt: now, updatedAt: now, lastOpenedAt: null };
    await database.insert(songs).values({ ...song, ...toColumns(draft) });
    return song;
  },
  async update(id, input) {
    validateId(id);
    const draft = songDraftSchema.parse(input);
    const [row] = await database.update(songs).set({ ...toColumns(draft), updatedAt: Date.now() }).where(eq(songs.id, id)).returning();
    if (!row) throw new Error('Song not found');
    return toSong(row);
  },
  async setFavorite(id, favorite) {
    validateId(id);
    await database.update(songs).set({ isFavorite: favorite, updatedAt: Date.now() }).where(eq(songs.id, id));
  },
  async markOpened(id, openedAt) {
    validateId(id);
    if (!Number.isSafeInteger(openedAt) || openedAt < 0) throw new RangeError('Invalid timestamp');
    await database.update(songs).set({ lastOpenedAt: sql`max(coalesce(${songs.lastOpenedAt}, 0), ${openedAt})` }).where(eq(songs.id, id));
  },
  async delete(id) {
    validateId(id);
    await database.delete(songs).where(eq(songs.id, id));
  },
  async deleteMany(ids) {
    ids.forEach(validateId);
    const unique = [...new Set(ids)];
    if (!unique.length) return;
    database.transaction((tx) => {
      // Bound SQLite parameters while keeping every batch in the same transaction.
      for (let start = 0; start < unique.length; start += 400) {
        const batch = unique.slice(start, start + 400);
        const affected = tx.select({ id: setlistItems.setlistId }).from(setlistItems).where(inArray(setlistItems.songId, batch)).all();
        for (const id of new Set(affected.map((row) => row.id))) tx.update(setlists).set({ updatedAt: Date.now() }).where(eq(setlists.id, id)).run();
        tx.delete(songs).where(inArray(songs.id, batch)).run();
      }
    });
  },
};
