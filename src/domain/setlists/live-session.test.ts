import { expect, it } from 'vitest';
import { insertLiveSong } from './live-session';
import type { ActiveSession } from './types';
import type { Song } from '../songs/types';
const song: Song = { id: 'song', title: 'Luz', artist: 'Ana', chordPro: '[C]Luz', originalKey: { tonic: 'C', mode: 'major' }, isFavorite: false, createdAt: 1, updatedAt: 1, lastOpenedAt: null };
const session: ActiveSession = { setlistId: 'list', name: 'Ensayo', activeItemId: 'first', entries: ['first', 'second'].map((id, position) => ({ song, item: { id, setlistId: 'list', songId: song.id, position, soundingKey: { tonic: 'F', mode: 'major' }, capoOffset: 2 } })) };
it('inserts a repeated song as a unique item without mutating the saved session', () => {
  const next = insertLiveSong(session, song, 'extra', false);
  expect(next.entries.map((entry) => entry.item.id)).toEqual(['first', 'extra', 'second']);
  expect(next.activeItemId).toBe('first'); expect(session.entries).toHaveLength(2);
  expect(next.entries[1]?.item.soundingKey).toBeNull(); expect(next.entries[1]?.item.capoOffset).toBe(0);
  expect(next.entries[0]?.item.soundingKey?.tonic).toBe('F');
  expect(insertLiveSong(session, song, 'extra', true).activeItemId).toBe('extra');
  expect(() => insertLiveSong(session, song, 'first', true)).toThrow();
});
