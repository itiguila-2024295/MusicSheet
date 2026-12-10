import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { MusicalKey } from '@/domain/music/types';

export const songs = sqliteTable('songs', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  chordPro: text('chord_pro').notNull(),
  lyrics: text('lyrics').notNull(),
  originalTonic: text('original_tonic').$type<MusicalKey['tonic']>().notNull(),
  originalMode: text('original_mode', { enum: ['major', 'minor'] }).notNull(),
  isFavorite: integer('is_favorite', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  lastOpenedAt: integer('last_opened_at'),
}, (table) => [index('songs_recent_idx').on(table.lastOpenedAt)]);
