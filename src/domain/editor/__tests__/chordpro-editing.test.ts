import { describe, expect, it } from 'vitest';
import { lyricAnchors, setChordAt } from '../chordpro-editing';
import { extractLyrics } from '../../music/chordpro-parser';

describe('tactile ChordPro editing', () => {
  it('keeps directive/chord offsets separate from editable lyrics', () => {
    const source = '{comment: Coro}\n[G]Bajo  la [D/F#]luz';
    expect(lyricAnchors(source).map((anchor) => anchor.text)).toEqual(['Bajo', 'la', 'luz']);
    for (const anchor of lyricAnchors(source)) expect(source.slice(anchor.start, anchor.end)).toBe(anchor.text);
  });
  it('inserts at any syllable without rewriting whitespace, sections or existing chords', () => {
    const source = '{comment: Coro}\n[G]caminando  de [D]vuelta\n';
    const offset = source.indexOf('nando');
    const changed = setChordAt(source, offset, 'Em7/B');
    expect(changed).toBe('{comment: Coro}\n[G]cami[Em7/B]nando  de [D]vuelta\n');
    expect(extractLyrics(changed)).toBe(extractLyrics(source));
    expect(setChordAt(changed, offset + '[Em7/B]'.length, null)).toBe(source);
  });
  it('replaces a chord at a word boundary, preserving malformed literal text', () => {
    expect(setChordAt('[G][D]casa', 6, 'Am')).toBe('[G][Am]casa');
    expect(setChordAt('[foo]casa', 5, 'C')).toBe('[foo][C]casa');
    expect(setChordAt('[G]casa', 3, null)).toBe('casa');
  });
  it('rejects invalid chord symbols, source offsets and edits inside markup', () => {
    for (const offset of [-1, 99, 1.2]) expect(() => setChordAt('casa', offset, 'C')).toThrow();
    expect(() => setChordAt('casa', 0, 'H')).toThrow();
    expect(() => setChordAt('[G]casa', 1, 'C')).toThrow();
    expect(() => setChordAt('{comment: Coro}', 0, 'C')).toThrow();
  });
});
