import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildSearchExpression } from '../src/data/repositories/search-expression';
import { songDraftSchema } from '../src/data/validation/song-schema';

let database: DatabaseSync;

beforeEach(() => {
  database = new DatabaseSync(':memory:');
  database.exec('PRAGMA foreign_keys = ON');
  for (const file of ['0000_initial.sql', '0001_songs_fts.sql']) {
    database.exec(readFileSync(`src/data/database/migrations/${file}`, 'utf8'));
  }
});
afterEach(() => database.close());

function insertSong() {
  database.prepare(`INSERT INTO songs
    (id, title, artist, chord_pro, lyrics, original_tonic, original_mode, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run('one', 'Río arriba', 'Tomás Rivera', '[D]Café al volver', 'Café al volver', 'D', 'major', 0, 0);
}

function search(text: string) {
  return database.prepare('SELECT song_id FROM songs_fts WHERE songs_fts MATCH ?').all(buildSearchExpression(text)!);
}

describe('SQLite migrations and full-text search', () => {
  it('searches title, artist and chord-free lyrics without accents', () => {
    insertSong();
    expect(search('rio')).toHaveLength(1);
    expect(search('tomas')).toHaveLength(1);
    expect(search('cafe')).toHaveLength(1);
    expect(search('D')).toHaveLength(0);
    expect(search('rio cafe')).toHaveLength(1);
  });
  it('updates and deletes the index atomically with song mutations', () => {
    insertSong();
    database.prepare('UPDATE songs SET lyrics = ? WHERE id = ?').run('Noche de luna', 'one');
    expect(search('cafe')).toHaveLength(0);
    expect(search('luna')).toHaveLength(1);
    database.prepare('DELETE FROM songs WHERE id = ?').run('one');
    expect(search('luna')).toHaveLength(0);
  });
  it('rolls back search index changes with failed transactions', () => {
    database.exec('BEGIN');
    insertSong();
    database.exec('ROLLBACK');
    expect(search('rio')).toHaveLength(0);
  });
  it('turns reserved query operators into literal terms and handles punctuation', () => {
    expect(buildSearchExpression('" OR * - :')).toBe('"OR"*');
    expect(buildSearchExpression('***')).toBeNull();
    insertSong();
    expect(search('rio " OR *')).toHaveLength(0);
  });
  it('rejects invalid external song fields before storage', () => {
    expect(songDraftSchema.safeParse({ title: '', artist: 'Autor', chordPro: '', originalKey: { tonic: 'H', mode: 'major' } }).success).toBe(false);
    expect(songDraftSchema.parse({ title: '  Luz  ', artist: 'Autor', chordPro: '[G]Luz', originalKey: { tonic: 'G', mode: 'minor' } }).title).toBe('Luz');
  });
});
