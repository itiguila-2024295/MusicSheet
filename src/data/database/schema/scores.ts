import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { songs } from './songs';

export const scores = sqliteTable('scores', {
  id: text('id').primaryKey(),
  songId: text('song_id').notNull().references(() => songs.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  instrument: text('instrument').notNull(),
  createdAt: integer('created_at').notNull(),
}, (table) => [index('scores_song_idx').on(table.songId)]);

export const scorePages = sqliteTable('score_pages', {
  id: text('id').primaryKey(),
  scoreId: text('score_id').notNull().references(() => scores.id, { onDelete: 'cascade' }),
  position: integer('position').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
});
