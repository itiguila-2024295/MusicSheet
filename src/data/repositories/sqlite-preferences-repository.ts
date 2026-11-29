import { z } from 'zod';
import { database } from '../database/client';
import { preferences } from '../database/schema';

export const preferenceSchema = z.object({
  theme: z.enum(['guitarra', 'piano', 'chelo']),
  notation: z.enum(['american', 'latin']),
  viewerZoom: z.coerce.number().min(0.65).max(2).catch(1),
  stageZoom: z.coerce.number().min(0.65).max(2).catch(1),
  showBeats: z.preprocess((value) => value === true || value === 'true', z.boolean()).default(false),
  stageControlsVisible: z.preprocess((value) => value === true || value === 'true', z.boolean()).default(false),
  stageDockVisible: z.preprocess((value) => value !== false && value !== 'false', z.boolean()).default(true),
});
export type SavedPreferences = z.infer<typeof preferenceSchema>;

export async function loadPreferences(): Promise<SavedPreferences | null> {
  const rows = await database.select().from(preferences);
  const result = preferenceSchema.safeParse(Object.fromEntries(rows.map((row) => [row.key, row.value])));
  return result.success ? result.data : null;
}

export async function savePreferences(value: Pick<SavedPreferences, 'theme' | 'notation' | 'viewerZoom' | 'stageZoom'> & Partial<Pick<SavedPreferences, 'showBeats' | 'stageControlsVisible' | 'stageDockVisible'>>): Promise<void> {
  const validated = preferenceSchema.parse(value);
  database.transaction((transaction) => {
    for (const [key, value] of Object.entries(validated)) {
      transaction.insert(preferences).values({ key, value: String(value) })
        .onConflictDoUpdate({ target: preferences.key, set: { value: String(value) } }).run();
    }
  });
}
