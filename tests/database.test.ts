import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildSearchExpression } from '../src/data/repositories/search-expression';
import { songDraftSchema } from '../src/data/validation/song-schema';

let database: DatabaseSync;

beforeEach(() => {
  database = new DatabaseSync(':memory:');
  database.exec('PRAGMA foreign_keys = ON');
  for (const file of ['0000_initial.sql', '0001_songs_fts.sql', '0002_setlists.sql']) {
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
  it('allows repeated songs with independent keys, and cascades only setlist items', () => {
    insertSong();
    database.exec("INSERT INTO setlists VALUES ('list', 'Viernes', 0, 0)");
    database.exec("INSERT INTO setlist_items (id, setlist_id, song_id, position, sounding_tonic, sounding_mode, capo_offset) VALUES ('a', 'list', 'one', 0, 'F', 'minor', 2), ('b', 'list', 'one', 1, NULL, NULL, 0)");
    expect(database.prepare('SELECT * FROM setlist_items').all()).toHaveLength(2);
    expect(database.prepare('SELECT original_tonic FROM songs').get()?.original_tonic).toBe('D');
    database.exec("DELETE FROM setlists WHERE id = 'list'");
    expect(database.prepare('SELECT * FROM setlist_items').all()).toHaveLength(0);
    expect(database.prepare('SELECT * FROM songs').all()).toHaveLength(1);
  });
  it('cascades song deletion and rejects invalid foreign keys, positions and capo values', () => {
    insertSong();
    database.exec("INSERT INTO setlists VALUES ('list', 'Viernes', 0, 0)");
    const statement = database.prepare('INSERT INTO setlist_items (id, setlist_id, song_id, position, capo_offset) VALUES (?, ?, ?, ?, ?)');
    statement.run('a', 'list', 'one', 0, 0);
    expect(() => statement.run('b', 'list', 'missing', 1, 0)).toThrow();
    expect(() => statement.run('b', 'list', 'one', 0, 0)).toThrow();
    expect(() => statement.run('b', 'list', 'one', 1, 12)).toThrow();
    expect(() => database.exec("INSERT INTO setlist_items (id, setlist_id, song_id, position, sounding_tonic) VALUES ('bad-key', 'list', 'one', 2, 'G')")).toThrow();
    database.exec("DELETE FROM songs WHERE id = 'one'");
    expect(database.prepare('SELECT * FROM setlist_items').all()).toHaveLength(0);
    expect(database.prepare('SELECT * FROM setlists').all()).toHaveLength(1);
  });
  it('reorders using disjoint temporary positions inside one transaction', () => {
    insertSong(); database.exec("INSERT INTO setlists VALUES ('list', 'Viernes', 0, 0)");
    database.exec("INSERT INTO setlist_items (id, setlist_id, song_id, position) VALUES ('a', 'list', 'one', 0), ('b', 'list', 'one', 1)");
    database.exec('BEGIN');
    database.exec("UPDATE setlist_items SET position = -position - 1 WHERE setlist_id = 'list'");
    database.exec("UPDATE setlist_items SET position = 1 WHERE id = 'a'; UPDATE setlist_items SET position = 0 WHERE id = 'b'");
    database.exec('COMMIT');
    expect(database.prepare('SELECT id FROM setlist_items ORDER BY position').all().map((row) => row.id)).toEqual(['b', 'a']);
  });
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
