import { createStore } from 'zustand/vanilla';
import { expect, it } from 'vitest';
import { createSessionSlice } from './session-slice';
import type { Song } from '../../domain/songs/types';
const song: Song = { id: 'song', title: 'Luz', artist: 'Ana', chordPro: '[G]Luz', originalKey: { tonic: 'G', mode: 'major' }, isFavorite: false, createdAt: 1, updatedAt: 1, lastOpenedAt: null };
it('keeps temporary keys per item, restores the stored key, and clears session changes on exit', () => {
  const store = createStore(createSessionSlice);
  store.getState().startSession('list', 'Ensayo', [{ song, item: { id: 'one', songId: song.id, setlistId: 'list', position: 0, soundingKey: { tonic: 'F', mode: 'major' }, capoOffset: 2 } }], 'one');
  store.getState().setLiveKey({ tonic: 'A', mode: 'minor' });
  expect(store.getState().sessionKeys.one?.mode).toBe('minor');
  expect(store.getState().session?.entries[0]?.item.soundingKey?.tonic).toBe('F');
  expect(store.getState().session?.entries[0]?.song.chordPro).toBe('[G]Luz');
  store.getState().setLiveKey(null); expect(store.getState().sessionKeys.one).toBeUndefined();
  store.getState().insertLiveSong(song, 'extra', true); expect(store.getState().sessionDirty).toBe(true);
  store.getState().setLiveKey({ tonic: 'D', mode: 'major' });
  expect(store.getState().sessionKeys.extra?.tonic).toBe('D');
  store.getState().previousSong(); expect(store.getState().session?.activeItemId).toBe('one');
  store.getState().endSession(); expect(store.getState().sessionKeys).toEqual({}); expect(store.getState().sessionDirty).toBe(false);
});
