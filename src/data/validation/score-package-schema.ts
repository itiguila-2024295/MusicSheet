import { z } from 'zod';
import { songDraftSchema } from './song-schema';

export const SCORE_FILE_LIMIT = 15 * 1024 * 1024;
export const SCORE_PACKAGE_LIMIT = 40 * 1024 * 1024;
export const scoreMimeSchema = z.enum(['application/pdf', 'image/jpeg', 'image/png']);
export const scoreFileNameSchema = z.string().regex(/^[a-zA-Z0-9-]+\.(pdf|jpg|png)$/);
export const scoreMetadataSchema = z.object({ title: z.string().trim().min(1).max(300), instrument: z.string().trim().min(1).max(100) });
export const scorePackageSchema = z.object({
  kind: z.literal('cancionero-score-song'), version: z.literal(1), song: songDraftSchema,
  scores: z.array(scoreMetadataSchema.extend({ pages: z.array(z.object({
    fileName: scoreFileNameSchema, mimeType: scoreMimeSchema,
  })).min(1).max(20).refine((pages) => pages.length === 1 || pages.every((page) => page.mimeType !== 'application/pdf'), 'A PDF must be a standalone document') })).max(20),
});

export function validateScoreBytes(bytes: Uint8Array, mimeType: z.infer<typeof scoreMimeSchema>): void {
  if (!bytes.length || bytes.length > SCORE_FILE_LIMIT) throw new Error('Invalid score file size');
  const valid = mimeType === 'application/pdf' ? bytes[0] === 37 && bytes[1] === 80 && bytes[2] === 68 && bytes[3] === 70 && bytes[4] === 45
    : mimeType === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
  if (!valid) throw new Error('Score file does not match its format');
}
