import { eq, asc } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import { database } from '../database/client';
import { scores, scorePages } from '../database/schema';
import { scoreMetadataSchema, scoreMimeSchema, validateScoreBytes } from '../validation/score-package-schema';

export type Score = typeof scores.$inferSelect & { pages: (typeof scorePages.$inferSelect)[] };
export type ScoreInputFile = { bytes: Uint8Array; mimeType: string };
const directory = () => new Directory(Paths.document, 'scores');
export function scoreFile(fileName: string): File {
  if (!/^[a-zA-Z0-9-]+\.(pdf|jpg|png)$/.test(fileName)) throw new Error('Invalid score filename');
  return new File(directory(), fileName);
}
export async function listScores(songId: string): Promise<Score[]> {
  const rows = await database.select().from(scores).where(eq(scores.songId, songId)).orderBy(asc(scores.createdAt));
  return Promise.all(rows.map(async (row) => ({ ...row, pages: await database.select().from(scorePages).where(eq(scorePages.scoreId, row.id)).orderBy(asc(scorePages.position)) })));
}
export function stageScore(songId: string, metadata: { title: string; instrument: string }, files: ScoreInputFile[]) {
  const parsed = scoreMetadataSchema.parse(metadata);
  if (!files.length || files.length > 20 || (files.length > 1 && files.some((file) => file.mimeType === 'application/pdf'))) throw new Error('Choose one PDF or up to 20 images');
  const checked = files.map((file) => { const mimeType = scoreMimeSchema.parse(file.mimeType); validateScoreBytes(file.bytes, mimeType); return { ...file, mimeType }; });
  directory().create({ intermediates: true, idempotent: true });
  const score = { id: randomUUID(), songId, ...parsed, createdAt: Date.now() };
  const pages: (typeof scorePages.$inferInsert)[] = [];
  const created: File[] = [];
  try {
    checked.forEach((input, position) => {
      const id = randomUUID(); const extension = input.mimeType === 'application/pdf' ? 'pdf' : input.mimeType === 'image/png' ? 'png' : 'jpg';
      const fileName = `${id}.${extension}`; const file = scoreFile(fileName); created.push(file);
      file.create(); file.write(input.bytes);
      pages.push({ id, scoreId: score.id, position, fileName, mimeType: input.mimeType });
    });
  } catch (error) { created.forEach((file) => { if (file.exists) file.delete(); }); throw error; }
  return { score, pages, cleanup: () => created.forEach((file) => { if (file.exists) file.delete(); }) };
}
export function addScore(songId: string, metadata: { title: string; instrument: string }, files: ScoreInputFile[]) {
  if (database.select({ id: scores.id }).from(scores).where(eq(scores.songId, songId)).all().length >= 20) throw new Error('A song supports up to 20 scores');
  const staged = stageScore(songId, metadata, files);
  try { database.transaction((tx) => { tx.insert(scores).values(staged.score).run(); tx.insert(scorePages).values(staged.pages).run(); }); }
  catch (error) { staged.cleanup(); throw error; }
}
export async function deleteScore(score: Score) {
  await database.delete(scores).where(eq(scores.id, score.id));
  score.pages.forEach((page) => { const file = scoreFile(page.fileName); if (file.exists) file.delete(); });
}

/** Recover unused files after interrupted imports or cascading song deletion. */
export async function cleanupUnusedScoreFiles(): Promise<void> {
  const folder = directory(); if (!folder.exists) return;
  const referenced = new Set((await database.select({ fileName: scorePages.fileName }).from(scorePages)).map((page) => page.fileName));
  for (const entry of folder.list()) if (entry instanceof File && !referenced.has(entry.name)) entry.delete();
}
