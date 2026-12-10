import { expect, it } from 'vitest';
import { editableCells, moveChordWithinLine, nearestLetter, type ChordToken } from '../chord-movement';
import { extractLyrics, parseChordPro } from '../../music/chordpro-parser';

function token(source: string, symbol: string): ChordToken {
  const start = source.indexOf(`[${symbol}]`); return { start, end: start + symbol.length + 2, symbol };
}
it('moves the G from vez to belleza while preserving lyrics and all annotated neighbors', () => {
  const source = '{comment: Coro}\n[D|hits=3]Me dio belleza en [G|beats=8|note=suave|alt=G7]vez de ceniza';
  const value = token(source, 'G|beats=8|note=suave|alt=G7');
  const moved = moveChordWithinLine(source, value, source.indexOf('belleza'));
  expect(moved).toBe('{comment: Coro}\n[D|hits=3]Me dio [G|beats=8|note=suave|alt=G7]belleza en vez de ceniza');
  expect(extractLyrics(moved)).toBe(extractLyrics(source));
  expect(parseChordPro(moved).issues).toEqual([]);
});
it('preserves both chords unless replacement is explicitly selected, in either movement direction', () => {
  const source = '[G|beats=8]Luz [D|hits=4]casa';
  const first = token(source, 'G|beats=8'); const last = token(source, 'D|hits=4');
  expect(moveChordWithinLine(source, first, source.indexOf('casa'))).toBe('Luz [D|hits=4][G|beats=8]casa');
  expect(moveChordWithinLine(source, first, source.indexOf('casa'), 'replace')).toBe('Luz [G|beats=8]casa');
  expect(moveChordWithinLine(source, last, source.indexOf('Luz'), 'replace')).toBe('[D|hits=4]Luz casa');
});
it('moves to an internal syllable or line end without changing source spelling', () => {
  const source = '[G]Cancio\u0301n del camino';
  expect(moveChordWithinLine(source, token(source, 'G'), source.indexOf('mino'))).toBe('Cancio\u0301n del ca[G]mino');
  expect(moveChordWithinLine(source, token(source, 'G'), source.length)).toBe('Cancio\u0301n del camino[G]');
  expect(() => moveChordWithinLine(source, token(source, 'G'), source.indexOf('\u0301'))).toThrow();
});
it('rejects crossing a logical line, stale symbols and insertion inside markup', () => {
  const source = '[G]Luz\n[D]Casa';
  expect(() => moveChordWithinLine(source, token(source, 'G'), source.indexOf('Casa'))).toThrow();
  expect(() => moveChordWithinLine(source, { ...token(source, 'G'), symbol: 'C' }, 3)).toThrow();
  expect(() => moveChordWithinLine('[G]Luz [D]Casa', token('[G]Luz [D]Casa', 'G'), 8)).toThrow();
});
it('keeps word and chord offsets exact including instrumental changes and mid-word chords', () => {
  const line = '[A][G|hits=3]be[D]lleza y [Em]luz';
  const cells = editableCells(line, 20);
  expect(cells.map((cell) => cell.text).join('')).toBe('belleza y luz');
  expect(cells.filter((cell) => cell.token).map((cell) => cell.token?.symbol)).toEqual(['A', 'G|hits=3', 'D', 'Em']);
  for (const cell of cells) expect(line.slice(cell.start - 20, cell.start - 20 + cell.text.length)).toBe(cell.text);
});
it('snaps only to nearby visible letters and respects wrapped visual rows', () => {
  const targets = [{ offset: 8, text: 'b', x: 20, y: 100, width: 10, height: 20 }, { offset: 10, text: 'l', x: 20, y: 150, width: 10, height: 20 }];
  expect(nearestLetter(targets, 25, 155)?.offset).toBe(10);
  expect(nearestLetter(targets, 18, 105)?.offset).toBe(8);
  expect(nearestLetter(targets, 400, 400)).toBeNull();
});
