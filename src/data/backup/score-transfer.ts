import { readScorePackage } from '../validation/score-archive';
import { strToU8, zipSync } from 'fflate';
import { File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { extractLyrics } from '../../domain/music/chordpro-parser';
import type { Song } from '../../domain/songs/types';
import { scorePackageSchema, SCORE_FILE_LIMIT, SCORE_PACKAGE_LIMIT } from '../validation/score-package-schema';
import { songDraftSchema } from '../validation/song-schema';
import { listScores, scoreFile, stageScore } from '../repositories/score-repository';
import { database } from '../database/client';
import { songs, scores, scorePages } from '../database/schema';

export { readScorePackage } from '../validation/score-archive';

export async function exportScoreSong(song: Song): Promise<File> {
  const documents = await listScores(song.id); const files: Record<string, Uint8Array> = {}; let total = 0;
  for (const document of documents) for (const page of document.pages) {
    const file = scoreFile(page.fileName);
    total += file.size;
    if (total > SCORE_PACKAGE_LIMIT || file.size > SCORE_FILE_LIMIT) throw new Error('Package too large');
    files[`scores/${page.fileName}`] = await file.bytes();
  }
  const manifest = scorePackageSchema.parse({ kind: 'cancionero-score-song', version: 1, song: songDraftSchema.parse(song),
    scores: documents.map((document) => ({ title: document.title, instrument: document.instrument, pages: document.pages.map(({ fileName, mimeType }) => ({ fileName, mimeType })) })) });
  files['manifest.json'] = strToU8(JSON.stringify(manifest));
  const bytes = zipSync(files, { level: 0 });
  if (bytes.length > SCORE_PACKAGE_LIMIT) throw new Error('Package too large');
  const output = new File(Paths.cache, `cancionero-${randomUUID()}.zip`); output.create(); output.write(bytes); return output;
}

/** Import as a new song; never overwrite an existing arrangement or chord sheet. */
export function importScorePackage(prepared: ReturnType<typeof readScorePackage>): string {
  const draft = songDraftSchema.parse(prepared.manifest.song); const id = randomUUID();
  const staged: ReturnType<typeof stageScore>[] = [];
  try {
    for (const document of prepared.documents) staged.push(stageScore(id, document, document.files));
    database.transaction((tx) => {
      const now = Date.now();
      tx.insert(songs).values({ id, title: draft.title, artist: draft.artist, chordPro: draft.chordPro, lyrics: extractLyrics(draft.chordPro), originalTonic: draft.originalKey.tonic, originalMode: draft.originalKey.mode, isFavorite: false, createdAt: now, updatedAt: now, lastOpenedAt: null }).run();
      for (const item of staged) { tx.insert(scores).values(item.score).run(); tx.insert(scorePages).values(item.pages).run(); }
    });
  } catch (error) { staged.forEach((item) => item.cleanup()); throw error; }
  return id;
}
