import { eq, sql } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { z } from 'zod';
import type { SetlistRepository } from '@/domain/setlists/repository';
import { validateOrder } from '@/domain/setlists/session';
import { validateCapo } from '@/domain/music/capo';
import { database } from '../database/client';
import { setlists, setlistItems, songs } from '../database/schema';
import { musicalKeySchema, songSchema } from '../validation/song-schema';

const nameSchema = z.string().trim().min(1).max(150);
const idSchema = z.string().min(1);
function touch(id: string) { database.update(setlists).set({ updatedAt: Date.now() }).where(eq(setlists.id, id)).run(); }

export const setlistRepository: SetlistRepository = {
  async list() { return database.select().from(setlists).orderBy(setlists.createdAt).all(); },
  async get(id) { return database.select().from(setlists).where(eq(setlists.id, idSchema.parse(id))).get() ?? null; },
  async create(name) {
    const now = Date.now();
    const value = { id: randomUUID(), name: nameSchema.parse(name), createdAt: now, updatedAt: now };
    database.insert(setlists).values(value).run();
    return value;
  },
  async rename(id, name) { database.update(setlists).set({ name: nameSchema.parse(name), updatedAt: Date.now() }).where(eq(setlists.id, id)).run(); },
  async delete(id) { database.delete(setlists).where(eq(setlists.id, idSchema.parse(id))).run(); },
  async getEntries(id) {
    return database.select().from(setlistItems).innerJoin(songs, eq(setlistItems.songId, songs.id))
      .where(eq(setlistItems.setlistId, idSchema.parse(id))).orderBy(setlistItems.position).all().map((row) => ({
        item: { id: row.setlist_items.id, setlistId: row.setlist_items.setlistId, songId: row.setlist_items.songId,
          position: row.setlist_items.position, capoOffset: validateCapo(row.setlist_items.capoOffset),
          soundingKey: row.setlist_items.soundingTonic === null ? null : musicalKeySchema.parse({ tonic: row.setlist_items.soundingTonic, mode: row.setlist_items.soundingMode }) },
        song: songSchema.parse({ ...row.songs, originalKey: { tonic: row.songs.originalTonic, mode: row.songs.originalMode } }),
      }));
  },
  async addItem(setlistId, songId) {
    database.transaction((tx) => {
      const row = tx.select({ position: sql<number>`coalesce(max(${setlistItems.position}), -1) + 1` }).from(setlistItems).where(eq(setlistItems.setlistId, setlistId)).get();
      tx.insert(setlistItems).values({ id: randomUUID(), setlistId, songId, position: row?.position ?? 0 }).run();
      touch(setlistId);
    });
  },
  async updateItem(id, settings) {
    const key = settings.soundingKey === null ? null : musicalKeySchema.parse(settings.soundingKey);
    database.transaction((tx) => {
      const row = tx.select().from(setlistItems).where(eq(setlistItems.id, id)).get();
      if (!row) throw new Error('Setlist item not found');
      tx.update(setlistItems).set({ soundingTonic: key?.tonic ?? null, soundingMode: key?.mode ?? null, capoOffset: validateCapo(settings.capoOffset) }).where(eq(setlistItems.id, id)).run();
      touch(row.setlistId);
    });
  },
  async removeItem(id) {
    database.transaction((tx) => {
      const row = tx.select().from(setlistItems).where(eq(setlistItems.id, id)).get();
      if (!row) return;
      tx.delete(setlistItems).where(eq(setlistItems.id, id)).run();
      touch(row.setlistId);
    });
  },
  async reorder(id, orderedItemIds) {
    database.transaction((tx) => {
      const existing = tx.select().from(setlistItems).where(eq(setlistItems.setlistId, id)).orderBy(setlistItems.position).all();
      validateOrder(existing.map((item) => item.id), orderedItemIds);
      // Disjoint negative positions prevent transient unique-index collisions.
      tx.update(setlistItems).set({ position: sql`-${setlistItems.position} - 1` }).where(eq(setlistItems.setlistId, id)).run();
      orderedItemIds.forEach((itemId, position) => tx.update(setlistItems).set({ position }).where(eq(setlistItems.id, itemId)).run());
      touch(id);
    });
  },
};
