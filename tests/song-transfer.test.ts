import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { beforeEach, expect, it, vi } from 'vitest';
import { applySongImport, exportSongs } from '../src/data/backup/song-transfer';
import { buildSongImportPlan } from '../src/domain/songs/import-plan';
import { parseSongPackage } from '../src/data/validation/song-package-schema';
import type { Song } from '../src/domain/songs/types';
import { loadPreferences, savePreferences } from '../src/data/repositories/sqlite-preferences-repository';
import { applyBackupImport, importBackup, prepareBackupImport } from '../src/data/backup/backup-service';
import { songRepository } from '../src/data/repositories/sqlite-song-repository';
const context = vi.hoisted(() => ({ raw: null as DatabaseSync | null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => globalThis.crypto.randomUUID() }));
vi.mock('expo-sqlite', () => ({ SQLiteDatabase: class {} }));
vi.mock('../src/data/database/client', async () => {
  const { drizzle } = await import('drizzle-orm/expo-sqlite/driver');
  const raw = new DatabaseSync(':memory:'); context.raw = raw;
  const client = { prepareSync: (query: string) => ({
    executeSync: (params: SQLInputValue[]) => {
      const statement = raw.prepare(query);
      if (statement.columns().length) return { getAllSync: () => statement.all(...params), getFirstSync: () => statement.get(...params) };
      return statement.run(...params);
    },
    executeForRawResultSync: (params: SQLInputValue[]) => ({ getAllSync: () => { const statement = raw.prepare(query); statement.setReturnArrays(true); return statement.all(...params); } }),
  }) };
  return { database: drizzle(client as unknown as Parameters<typeof drizzle>[0]) };
});
const original: Song = { id: 'original', title: 'Río arriba', artist: 'Ana', chordPro: '[G]Casa', originalKey: { tonic: 'G', mode: 'major' }, isFavorite: true, createdAt: 1, updatedAt: 1, lastOpenedAt: 1 };
beforeEach(() => {
  const raw = context.raw!;
  raw.exec('PRAGMA foreign_keys=OFF; DROP TABLE IF EXISTS songs_fts; DROP TABLE IF EXISTS setlist_items; DROP TABLE IF EXISTS setlists; DROP TABLE IF EXISTS songs; DROP TABLE IF EXISTS preferences; PRAGMA foreign_keys=ON;');
  for (const file of ['0000_initial.sql', '0001_songs_fts.sql', '0002_setlists.sql']) raw.exec(readFileSync(`src/data/database/migrations/${file}`, 'utf8'));
  raw.prepare("INSERT INTO songs (id,title,artist,chord_pro,lyrics,original_tonic,original_mode,is_favorite,created_at,updated_at,last_opened_at) VALUES ('original','Río arriba','Ana','[G]Casa','Casa','G','major',1,1,1,1)").run();
  raw.exec("INSERT INTO setlists VALUES ('list','Ensayo',1,1); INSERT INTO setlist_items(id,setlist_id,song_id,position,capo_offset) VALUES ('item','list','original',0,2)");
});
it('replaces in one transaction while preserving favorite, identity, setlist links and FTS', () => {
  const incoming = { ...original, chordPro: '[Am]Nueva letra', originalKey: { tonic: 'A', mode: 'minor' } } as const;
  const result = applySongImport(buildSongImportPlan([incoming], [original]), [{ action: 'replace', targetId: 'original' }]);
  expect(result.replaced).toBe(1);
  const row = context.raw!.prepare('SELECT * FROM songs').get();
  expect(row?.id).toBe('original'); expect(row?.is_favorite).toBe(1); expect(row?.created_at).toBe(1);
  expect(context.raw!.prepare('SELECT song_id FROM setlist_items').get()?.song_id).toBe('original');
  expect(context.raw!.prepare("SELECT song_id FROM songs_fts WHERE songs_fts MATCH 'Nueva'").get()?.song_id).toBe('original');
});
it('rolls back preceding inserts if a replacement became stale', () => {
  context.raw!.exec('UPDATE songs SET updated_at=2');
  const rows = buildSongImportPlan([{ ...original, title: 'Otra' }, original], [original]);
  expect(() => applySongImport(rows, [{ action: 'add' }, { action: 'replace', targetId: 'original' }])).toThrow();
  expect(context.raw!.prepare('SELECT count(*) AS count FROM songs').get()?.count).toBe(1);
});
it('shares only song drafts and rejects unsupported or oversized import formats', () => {
  const text = exportSongs([original]); expect(parseSongPackage(text)).toHaveLength(1);
  expect(text).not.toContain('isFavorite'); expect(text).not.toContain('setlists'); expect(text).not.toContain('original"');
  expect(() => parseSongPackage('{"kind":"cancionero-songs","version":99,"songs":[]}')).toThrow();
  expect(parseSongPackage(JSON.stringify({ version: 1, exportedAt: 1, songs: [original], setlists: [], items: [] }))).toHaveLength(1);
});
it('persists independent reading sizes as scalar SQLite preferences', async () => {
  await savePreferences({ theme: 'piano', notation: 'latin', viewerZoom: 1.45, stageZoom: 0.75 });
  expect(await loadPreferences()).toEqual({ theme: 'piano', notation: 'latin', viewerZoom: 1.45, stageZoom: 0.75, showBeats: false, stageControlsVisible: false, stageDockVisible: true });
  await savePreferences({ theme: 'piano', notation: 'latin', viewerZoom: 1.45, stageZoom: 0.75, showBeats: true });
  expect(await loadPreferences()).toMatchObject({ showBeats: true });
  context.raw!.exec("DELETE FROM preferences WHERE key IN ('viewerZoom','stageZoom')");
  expect(await loadPreferences()).toMatchObject({ viewerZoom: 1, stageZoom: 1 });
});

it('restores stage visibility preferences and uses reading-first defaults for older installations', async () => {
  await savePreferences({ theme: 'guitarra', notation: 'american', viewerZoom: 1, stageZoom: 1, stageControlsVisible: true, stageDockVisible: false });
  expect(await loadPreferences()).toMatchObject({ stageControlsVisible: true, stageDockVisible: false });
  context.raw!.exec("DELETE FROM preferences WHERE key IN ('stageControlsVisible','stageDockVisible')");
  expect(await loadPreferences()).toMatchObject({ stageControlsVisible: false, stageDockVisible: true });
});

function backupText(incoming: readonly Song[]) {
  return JSON.stringify({ version: 1, exportedAt: 1, songs: incoming,
    setlists: [{ id: 'remote-list', name: 'Importado', createdAt: 1, updatedAt: 1 }],
    items: incoming.map((song, position) => ({ id: `remote-${position}`, setlistId: 'remote-list', songId: song.id,
      position, soundingKey: { tonic: 'F', mode: 'major' }, capoOffset: 2 })),
  });
}
it('deletes selected songs and their repeated entries while retaining every setlist and unselected song', async () => {
  const keep = await songRepository.create({ title: 'Conservar', artist: '', chordPro: '[G]Luz', originalKey: { tonic: 'G', mode: 'major' } });
  const remove = await songRepository.create({ title: 'Eliminar', artist: '', chordPro: '[D]Otra', originalKey: { tonic: 'D', mode: 'major' } });
  context.raw!.prepare("INSERT INTO setlist_items(id,setlist_id,song_id,position) VALUES ('keep','list',?,1),('remove','list',?,2),('repeat','list','original',3)").run(keep.id, remove.id);
  context.raw!.exec("INSERT INTO setlists VALUES ('empty','Vacío',1,1); INSERT INTO setlist_items(id,setlist_id,song_id,position) VALUES ('last','empty','original',0)");
  await songRepository.deleteMany(['original', remove.id, 'original']);
  expect(context.raw!.prepare('SELECT id FROM songs').all().map((row) => row.id)).toEqual([keep.id]);
  expect(context.raw!.prepare('SELECT id FROM setlists ORDER BY id').all().map((row) => row.id)).toEqual(['empty', 'list']);
  expect(context.raw!.prepare('SELECT id FROM setlist_items').all().map((row) => row.id)).toEqual(['keep']);
  expect(context.raw!.prepare("SELECT song_id FROM songs_fts WHERE songs_fts MATCH 'Casa'").all()).toHaveLength(0);
});
it('rolls back all selected deletions and cascades when a later deletion fails', async () => {
  const other = await songRepository.create({ title: 'Protegida', artist: '', chordPro: '[G]Luz', originalKey: { tonic: 'G', mode: 'major' } });
  context.raw!.exec(`CREATE TRIGGER prevent_delete BEFORE DELETE ON songs WHEN OLD.id != 'original' BEGIN SELECT RAISE(ABORT, 'fixture failure'); END`);
  await expect(songRepository.deleteMany(['original', other.id])).rejects.toThrow();
  expect(context.raw!.prepare('SELECT id FROM songs').all()).toHaveLength(2);
  expect(context.raw!.prepare('SELECT id FROM setlist_items').all()).toHaveLength(1);
  expect(context.raw!.prepare("SELECT song_id FROM songs_fts WHERE songs_fts MATCH 'Casa'").all()).toHaveLength(1);
});

it('keeps recents monotonic when deferred open writes finish out of order', async () => {
  await songRepository.markOpened('original', 300);
  await songRepository.markOpened('original', 200);
  expect((await songRepository.get('original'))?.lastOpenedAt).toBe(300);
});
it('keeps normalized backup duplicates and reconnects imported lists to the local song', () => {
  const text = backupText([{ ...original, id: 'remote', title: 'RIO ARRIBA', artist: ' ANA ' }]);
  const plan = prepareBackupImport(`\uFEFF${text}`);
  expect(plan.rows[0]?.matches[0]?.id).toBe(original.id);
  const result = applyBackupImport(plan, [{ action: 'keep' }]);
  expect(result).toMatchObject({ songs: 0, kept: 1, setlists: 1, skippedItems: 0 });
  expect(context.raw!.prepare('SELECT count(*) AS count FROM songs').get()?.count).toBe(1);
  const imported = context.raw!.prepare("SELECT * FROM setlist_items WHERE id != 'item'").get();
  expect(imported).toMatchObject({ song_id: 'original', sounding_tonic: 'F', sounding_mode: 'major', capo_offset: 2 });
  importBackup(text);
  expect(context.raw!.prepare('SELECT count(*) AS count FROM songs').get()?.count).toBe(1);
});
it('replaces backup duplicates without losing favorites or old and imported list references', () => {
  const plan = prepareBackupImport(backupText([{ ...original, id: 'remote', chordPro: '[Am]Renovada', isFavorite: false }]));
  expect(applyBackupImport(plan, [{ action: 'replace', targetId: original.id }]).replaced).toBe(1);
  expect(context.raw!.prepare("SELECT * FROM songs WHERE id='original'").get()).toMatchObject({ chord_pro: '[Am]Renovada', is_favorite: 1, created_at: 1 });
  expect(context.raw!.prepare("SELECT count(*) AS count FROM setlist_items WHERE song_id='original'").get()?.count).toBe(2);
  expect(context.raw!.prepare("SELECT song_id FROM songs_fts WHERE songs_fts MATCH 'Renovada'").get()?.song_id).toBe(original.id);
});
it('deduplicates songs within a backup and keeps both setlist entries with their positions', () => {
  const first = { ...original, id: 'first', title: 'Nueva canción' };
  const text = backupText([first, { ...first, id: 'second', title: 'NUEVA CANCION' }]);
  const result = importBackup(text);
  expect(result).toMatchObject({ songs: 1, kept: 1, skippedItems: 0 });
  const imported = context.raw!.prepare("SELECT song_id,position FROM setlist_items WHERE id != 'item' ORDER BY position").all();
  expect(imported).toHaveLength(2); expect(imported[0]?.song_id).toBe(imported[1]?.song_id);
  expect(imported.map((item) => item.position)).toEqual([0, 1]);
});
it('rolls back backup songs and lists if the review becomes stale', () => {
  const plan = prepareBackupImport(backupText([{ ...original, id: 'new', title: 'Otra' }, { ...original, id: 'remote' }]));
  context.raw!.exec('UPDATE songs SET updated_at=2');
  expect(() => applyBackupImport(plan, [{ action: 'add' }, { action: 'keep' }])).toThrow();
  expect(context.raw!.prepare('SELECT count(*) AS count FROM songs').get()?.count).toBe(1);
  expect(context.raw!.prepare('SELECT count(*) AS count FROM setlists').get()?.count).toBe(1);
});
it('requires fresh review for new local duplicates and rejects replacing a target twice', () => {
  const plan = prepareBackupImport(backupText([{ ...original, id: 'remote' }, { ...original, id: 'remote2' }]));
  expect(() => applyBackupImport(plan, [{ action: 'replace', targetId: original.id }, { action: 'replace', targetId: original.id }])).toThrow();
  expect(context.raw!.prepare('SELECT updated_at FROM songs').get()?.updated_at).toBe(1);
  const fresh = prepareBackupImport(backupText([{ ...original, id: 'new', title: 'Nueva' }]));
  applySongImport(buildSongImportPlan([{ ...original, title: 'Nueva' }], []), [{ action: 'add' }]);
  expect(() => applyBackupImport(fresh, [{ action: 'add' }])).toThrow();
});
it('imports another backup version only when explicitly selected', () => {
  const plan = prepareBackupImport(backupText([{ ...original, id: 'remote' }]));
  expect(applyBackupImport(plan, [{ action: 'add' }]).songs).toBe(1);
  const added = context.raw!.prepare("SELECT * FROM songs WHERE id != 'original'").get();
  expect(added?.title).toBe('Río arriba (versión importada)');
  expect(context.raw!.prepare("SELECT song_id FROM setlist_items WHERE id != 'item'").get()?.song_id).toBe(added?.id);
});
it('reports omitted list entries when the user skips a new backup song', () => {
  const plan = prepareBackupImport(backupText([{ ...original, id: 'remote', title: 'Nueva' }]));
  expect(applyBackupImport(plan, [{ action: 'keep' }])).toMatchObject({ songs: 0, skippedItems: 1, setlists: 1 });
  expect(context.raw!.prepare('SELECT count(*) AS count FROM setlist_items').get()?.count).toBe(1);
});
