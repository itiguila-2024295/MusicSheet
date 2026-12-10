import { eq } from 'drizzle-orm';
import { extractLyrics } from '@/domain/music/chordpro-parser';
import { sampleSongs } from '@/shared/fixtures/sample-songs';
import { database } from './client';
import { preferences, songs } from './schema';
import { songDraftSchema } from '../validation/song-schema';

export async function initializeSamples(): Promise<void> {
  database.transaction((transaction) => {
    const [seeded] = transaction.select().from(preferences).where(eq(preferences.key, 'samples-seeded')).all();
    if (seeded) return;
    const now = Date.now();
    for (const [index, input] of sampleSongs.entries()) {
      const draft = songDraftSchema.parse(input);
      transaction.insert(songs).values({ title: draft.title, artist: draft.artist, chordPro: draft.chordPro,
        originalTonic: draft.originalKey.tonic, originalMode: draft.originalKey.mode,
        id: `sample-${index + 1}`, lyrics: extractLyrics(draft.chordPro), isFavorite: false,
        createdAt: now + index, updatedAt: now + index, lastOpenedAt: null }).onConflictDoNothing().run();
    }
    transaction.insert(preferences).values({ key: 'samples-seeded', value: '1' }).run();
  });
}
