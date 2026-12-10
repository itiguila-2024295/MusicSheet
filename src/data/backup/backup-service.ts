import { randomUUID } from 'expo-crypto';
import { eq } from 'drizzle-orm';
import { extractLyrics } from '../../domain/music/chordpro-parser';
import { buildSongImportPlan, sameSongContent, songIdentity, type SongImportChoice, type SongImportRow } from '../../domain/songs/import-plan';
import { database } from '../database/client';
import { songs, setlistItems, setlists } from '../database/schema';
import { backupSchema, type Backup } from '../validation/backup-schema';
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

export interface BackupImportPlan { backup: Backup; rows: SongImportRow[] }

export function prepareBackupImport(text: string): BackupImportPlan {
  if (text.length > 25 * 1024 * 1024) throw new Error('Backup exceeds size limit');
  const backup = backupSchema.parse(JSON.parse(text.replace(/^\uFEFF/, '')) as unknown);
  const existing = database.select().from(songs).all().map((row) => songSchema.parse({ ...row, originalKey: { tonic: row.originalTonic, mode: row.originalMode } }));
  return { backup, rows: buildSongImportPlan(backup.songs, existing) };
}

/** Import songs and list references atomically after explicit conflict review. */
export function applyBackupImport(plan: BackupImportPlan, choices: readonly SongImportChoice[]) {
  const value = backupSchema.parse(plan.backup);
  if (plan.rows.length !== value.songs.length || choices.length !== value.songs.length) throw new Error('Invalid backup review');
  const result = { songs: 0, replaced: 0, kept: 0, setlists: value.setlists.length, skippedItems: 0 };
  const songIds = new Map<string, string>();
  const listIds = new Map(value.setlists.map((list) => [list.id, randomUUID()]));
  database.transaction((tx) => {
    const existing = tx.select().from(songs).all();
    const existingIdentities = new Set(existing.map(songIdentity));
    const byId = new Map(existing.map((song) => [song.id, song]));
    const byIdentity = new Map<string, string>();
    existing.forEach((song) => { const identity = songIdentity(song); if (!byIdentity.has(identity)) byIdentity.set(identity, song.id); });
    const replaced = new Set<string>();
    value.songs.forEach((song, index) => {
      const row = plan.rows[index]; const choice = choices[index]; const identity = songIdentity(song);
      if (!row || !choice || !sameSongContent(row.draft, song)) throw new Error('Invalid reviewed song');
      // Reject outdated reviews before reusing or replacing a local song.
      for (const match of row.matches) {
        const current = byId.get(match.id);
        if (!current || current.updatedAt !== match.updatedAt || songIdentity(current) !== identity) throw new Error('Backup conflict changed; review again');
      }
      if (!row.matches.length && existingIdentities.has(identity)) throw new Error('New backup conflict; review again');
      if (choice.action === 'keep') {
        const target = row.matches[0]?.id ?? byIdentity.get(identity);
        if (target) songIds.set(song.id, target);
        result.kept++; return;
      }
      const title = choice.action === 'add' && (row.matches.length || row.repeatedInFile) ? `${song.title.slice(0, 265)} (versión importada)` : song.title;
      const columns = { title, artist: song.artist, chordPro: song.chordPro, lyrics: extractLyrics(song.chordPro),
        originalTonic: song.originalKey.tonic, originalMode: song.originalKey.mode };
      let target: string;
      if (choice.action === 'replace') {
        const match = row.matches.find((candidate) => candidate.id === choice.targetId);
        if (!match || replaced.has(match.id)) throw new Error('Invalid replacement target');
        replaced.add(match.id); target = match.id;
        tx.update(songs).set({ ...columns, updatedAt: Date.now() }).where(eq(songs.id, target)).run();
        result.replaced++;
      } else {
        target = randomUUID();
        tx.insert(songs).values({ ...columns, id: target, isFavorite: song.isFavorite, createdAt: song.createdAt,
          updatedAt: song.updatedAt, lastOpenedAt: song.lastOpenedAt }).run();
        result.songs++;
      }
      songIds.set(song.id, target);
      if (!byIdentity.has(identity)) byIdentity.set(identity, target);
    });
    for (const list of value.setlists) tx.insert(setlists).values({ ...list, id: listIds.get(list.id)! }).run();
    for (const item of value.items) {
      const songId = songIds.get(item.songId);
      if (!songId) { result.skippedItems++; continue; }
      tx.insert(setlistItems).values({ id: randomUUID(), setlistId: listIds.get(item.setlistId)!,
        songId, position: item.position, soundingTonic: item.soundingKey?.tonic ?? null,
        soundingMode: item.soundingKey?.mode ?? null, capoOffset: item.capoOffset }).run();
    }
  });
  return result;
}

/** Safe default for non-UI callers: keep duplicates and append new songs only. */
export function importBackup(text: string) {
  const plan = prepareBackupImport(text);
  return applyBackupImport(plan, plan.rows.map((row) => ({ action: row.matches.length || row.repeatedInFile ? 'keep' : 'add' })));
}
