import { expect, it } from 'vitest';
import { buildSongImportPlan, sameSongContent, songIdentity } from './import-plan';
import type { Song, SongDraft } from './types';
const draft: SongDraft = { title: 'Río arriba', artist: 'Ana', chordPro: '[G]Casa', originalKey: { tonic: 'G', mode: 'major' } };
const saved: Song = { ...draft, id: 'one', createdAt: 1, updatedAt: 1, isFavorite: true, lastOpenedAt: null };
it('finds candidates with normalized Spanish titles/authors while preserving different arrangements', () => {
  expect(songIdentity(draft)).toBe(songIdentity({ title: ' RIO   ARRIBA! ', artist: 'ANA' }));
  const rows = buildSongImportPlan([{ ...draft, chordPro: '[Am]Casa' }, draft], [saved]);
  expect(rows[0]?.matches[0]?.id).toBe('one');
  expect(rows[1]?.repeatedInFile).toBe(true);
  expect(sameSongContent(draft, { ...draft, chordPro: '[Am]Casa' })).toBe(false);
  expect(buildSongImportPlan([{ ...draft, artist: 'Otra autora' }], [saved])[0]?.matches).toEqual([]);
});
it('compares content without treating internal IDs or line endings as song changes', () => {
  expect(sameSongContent({ ...draft, chordPro: '[G]Casa\r\nLuz' }, { ...draft, chordPro: '[G]Casa\nLuz' })).toBe(true);
  expect(sameSongContent(draft, { ...draft, originalKey: { tonic: 'G', mode: 'minor' } })).toBe(false);
});
