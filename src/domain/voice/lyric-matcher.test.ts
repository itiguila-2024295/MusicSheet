import { expect, it } from 'vitest';
import { boundedDistance, buildLyricIndex, createConfirmationGate, matchLyrics, normalizeSpeech, transitionReady } from './lyric-matcher';
it('normalizes Spanish accents and punctuation', () => {
  expect(normalizeSpeech('¡RÍO, canción!')).toBe('rio cancion');
});
it('bounds edit distance and accepts small transcription errors', () => {
  expect(boundedDistance('casa', 'caza', 1)).toBe(1);
  expect(boundedDistance('casa', 'abcdefg', 1)).toBeGreaterThan(1);
  expect(boundedDistance('x'.repeat(181), 'x'.repeat(181), 3)).toBeGreaterThan(3);
});
it('matches only sufficiently long unique phrases within the supplied setlist', () => {
  const index = buildLyricIndex([{ id: 'first', lyrics: 'Bajo la luz de la tarde vuelvo a casa caminando' }, { id: 'next', lyrics: 'Rio arriba voy cantando por el valle de mi pueblo' }]);
  expect(matchLyrics('río arriba voy cantando por el valle', index)).toBe('next');
  expect(matchLyrics('rio ariba voy cantando por el valle', index)).toBe('next');
  expect(matchLyrics('rio arriba', index)).toBeNull();
  expect(matchLyrics('estas palabras no estan en las canciones', index)).toBeNull();
  expect(matchLyrics('rio arriba voy cantando por el valle', [...index, { ...index[1]!, id: 'duplicate' }])).toBeNull();
});
it('requires the whole countdown and rejects an obsolete target', () => {
  const pending = { targetId: 'next', deadline: 3000 };
  expect(transitionReady(pending, 2999, 'next')).toBe(false);
  expect(transitionReady(pending, 3000, 'next')).toBe(true);
  expect(transitionReady(pending, 3001, 'other')).toBe(false);
  expect(transitionReady(null, 4000, 'next')).toBe(false);
});
it('requires consecutive independent confirmations and resets after cancellation or mismatch', () => {
  const gate = createConfirmationGate();
  expect(gate.observe('next', 1)).toBe(false);
  expect(gate.observe('next', 1)).toBe(false);
  expect(gate.observe('next', 2)).toBe(true);
  gate.reset();
  expect(gate.observe('next', 3)).toBe(false);
  expect(gate.observe(null, 4)).toBe(false);
  expect(gate.observe('next', 5)).toBe(false);
  expect(gate.observe('different', 6)).toBe(false);
});
