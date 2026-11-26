import { eq } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { database } from '../database/client';
import { songs } from '../database/schema';
import { songDraftSchema, songSchema } from '../validation/song-schema';
import { songPackageSchema } from '../validation/song-package-schema';
import { extractLyrics } from '../../domain/music/chordpro-parser';
import { songIdentity, type SongImportChoice, type SongImportRow } from '../../domain/songs/import-plan';
import type { Song } from '../../domain/songs/types';

export function exportSongs(selected: readonly Song[]): string {
  return JSON.stringify(songPackageSchema.parse({ kind: 'cancionero-songs', version: 1, exportedAt: Date.now(), songs: selected.map((song) => songDraftSchema.parse(song)) }), null, 2);
}
export function applySongImport(rows: readonly SongImportRow[], choices: readonly SongImportChoice[]) {
  if (rows.length !== choices.length || rows.length > 500) throw new Error('Invalid review');
  const result = { added: 0, replaced: 0, kept: 0 }; const replaced = new Set<string>();
  database.transaction((tx) => {
    rows.forEach((row, index) => {
      const choice = choices[index]; if (!choice) throw new Error('Missing choice');
      if (choice.action === 'keep') { result.kept++; return; }
      const draft = songDraftSchema.parse(row.draft);
      const title = choice.action === 'add' && (row.matches.length > 0 || row.repeatedInFile) ? `${draft.title.slice(0, 265)} (versión importada)` : draft.title;
      const columns = { title, artist: draft.artist, chordPro: draft.chordPro, originalTonic: draft.originalKey.tonic, originalMode: draft.originalKey.mode, lyrics: extractLyrics(draft.chordPro), updatedAt: Date.now() };
      if (choice.action === 'replace') {
        const expected = row.matches.find((song) => song.id === choice.targetId);
        const current = tx.select().from(songs).where(eq(songs.id, choice.targetId)).get();
        if (!expected || !current || replaced.has(current.id) || current.updatedAt !== expected.updatedAt || songIdentity(songSchema.parse({ ...current, originalKey: { tonic: current.originalTonic, mode: current.originalMode } })) !== songIdentity(draft)) throw new Error('Import conflict changed; review again');
        replaced.add(current.id);
        tx.update(songs).set(columns).where(eq(songs.id, current.id)).run(); result.replaced++;
      } else {
        tx.insert(songs).values({ ...columns, id: randomUUID(), isFavorite: false, createdAt: Date.now(), lastOpenedAt: null }).run(); result.added++;
      }
    });
  });
  return result;
}
