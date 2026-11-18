import { z } from 'zod';

export const musicalKeySchema = z.object({
  tonic: z.templateLiteral([z.enum(['C', 'D', 'E', 'F', 'G', 'A', 'B']), z.enum(['', '#', 'b'])]),
  mode: z.enum(['major', 'minor']),
});

export const songDraftSchema = z.object({
  title: z.string().trim().min(1).max(300),
  artist: z.string().trim().max(300),
  chordPro: z.string().max(500_000),
  originalKey: musicalKeySchema,
});

export const songSchema = songDraftSchema.extend({
  id: z.string().min(1),
  isFavorite: z.boolean(),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
  lastOpenedAt: z.number().int().nonnegative().nullable(),
});
