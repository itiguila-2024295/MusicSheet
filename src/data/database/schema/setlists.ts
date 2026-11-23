import { check, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import type { MusicalKey } from '@/domain/music/types';
import { songs } from './songs';

export const setlists = sqliteTable('setlists', {
  id: text('id').primaryKey(), name: text('name').notNull(),
  createdAt: integer('created_at').notNull(), updatedAt: integer('updated_at').notNull(),
});
export const setlistItems = sqliteTable('setlist_items', {
  id: text('id').primaryKey(),
  setlistId: text('setlist_id').notNull().references(() => setlists.id, { onDelete: 'cascade' }),
  songId: text('song_id').notNull().references(() => songs.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
  soundingTonic: text('sounding_tonic').$type<MusicalKey['tonic']>(),
  soundingMode: text('sounding_mode', { enum: ['major', 'minor'] }),
  capoOffset: integer('capo_offset').notNull().default(0),
}, (table) => [
  uniqueIndex('setlist_item_position_idx').on(table.setlistId, table.position),
  check('setlist_item_capo_check', sql`${table.capoOffset} BETWEEN 0 AND 11`),
  check('setlist_item_key_check', sql`(${table.soundingTonic} IS NULL AND ${table.soundingMode} IS NULL) OR (${table.soundingTonic} IS NOT NULL AND ${table.soundingMode} IS NOT NULL AND ${table.soundingMode} IN ('major', 'minor'))`),
]);
