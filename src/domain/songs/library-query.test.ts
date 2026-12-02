import { expect, it } from 'vitest';
import { equivalentTonics, sortSongsByTitle } from './library-query';
import type { Song } from './types';

it('matches enharmonic tonics including boundary accidentals', () => {
  expect(equivalentTonics('F#')).toEqual(['F#', 'Gb']);
  expect(equivalentTonics('Gb')).toEqual(equivalentTonics('F#'));
  expect(equivalentTonics('C')).toEqual(['C', 'B#']);
  expect(equivalentTonics('B')).toEqual(['Cb', 'B']);
});

it('sorts Spanish accented titles and numeric titles without mutating songs', () => {
  const fixture = (id: string, title: string): Song => ({ id, title, artist: '', chordPro: '', originalKey: { tonic: 'C', mode: 'major' }, isFavorite: false, createdAt: 0, updatedAt: 0, lastOpenedAt: null });
  const songs = [fixture('1', 'Zorro'), fixture('2', 'Árbol'), fixture('3', 'Canto 10'), fixture('4', 'Canto 2'), fixture('5', 'Ñandú'), fixture('6', 'Nube')];
  const original = JSON.stringify(songs);
  expect(sortSongsByTitle(songs, false).map((song) => song.title)).toEqual(['Árbol', 'Canto 2', 'Canto 10', 'Nube', 'Ñandú', 'Zorro']);
  expect(sortSongsByTitle(songs, true).map((song) => song.title)).toEqual(['Zorro', 'Ñandú', 'Nube', 'Canto 10', 'Canto 2', 'Árbol']);
  expect(JSON.stringify(songs)).toBe(original);
});
