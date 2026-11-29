import { parseAnnotatedChord } from '../music/chord-annotations';
import { moveChordTo } from './chordpro-editing';

export interface ChordToken { start: number; end: number; symbol: string }
export interface EditableCell { start: number; text: string; token: ChordToken | null }
export function editableCells(source: string, base = 0): EditableCell[] {
  const cells: EditableCell[] = []; let cursor = 0; let token: ChordToken | null = null;
  const emit = (text: string, start: number) => {
    const words = Array.from(text.matchAll(/\S+\s*|\s+/gu));
    if (!words.length && token) cells.push({ start: base + start, text: '', token });
    words.forEach((word, index) => cells.push({ start: base + start + word.index, text: word[0], token: index === 0 ? token : null }));
  };
  for (const match of source.matchAll(/\[([^\]\n]*)\]/g)) {
    if (!parseAnnotatedChord(match[1] ?? '')) continue;
    if (match.index > cursor || token) emit(source.slice(cursor, match.index), cursor);
    token = { start: base + match.index, end: base + match.index + match[0].length, symbol: match[1]! };
    cursor = match.index + match[0].length;
  }
  emit(source.slice(cursor), cursor);
  return cells;
}
export function destinationChord(source: string, token: ChordToken, target: number): ChordToken | null {
  const match = /\[([^\]\n]*)\]$/.exec(source.slice(0, target));
  return match && match.index !== token.start && parseAnnotatedChord(match[1] ?? '')
    ? { start: match.index, end: target, symbol: match[1]! } : null;
}
export function moveChordWithinLine(source: string, token: ChordToken, target: number, collision: 'keep' | 'replace' = 'keep'): string {
  if (source.slice(token.start, token.end) !== `[${token.symbol}]`) throw new Error('Chord changed');
  const beginning = source.lastIndexOf('\n', token.start - 1) + 1;
  const newline = source.indexOf('\n', token.end); const ending = newline < 0 ? source.length : newline;
  if (target < beginning || target > ending) throw new Error('Destination must be in the same source line');
  if (/^\p{M}/u.test(source.slice(target)) || (target > 0 && /[\uD800-\uDBFF]/.test(source[target - 1]!) && /[\uDC00-\uDFFF]/.test(source[target] ?? ''))) throw new Error('Destination splits a character');
  const existing = destinationChord(source, token, target);
  if (collision === 'replace' && existing) {
    const length = existing.end - existing.start;
    const stripped = source.slice(0, existing.start) + source.slice(existing.end);
    return moveChordTo(stripped, token.start > existing.start ? token.start - length : token.start,
      token.end > existing.end ? token.end - length : token.end, target - length);
  }
  return moveChordTo(source, token.start, token.end, target);
}

export interface LetterTarget { offset: number; text: string; x: number; y: number; width: number; height: number }
export function nearestLetter(targets: readonly LetterTarget[], x: number, y: number): LetterTarget | null {
  let best: LetterTarget | null = null; let distance = Infinity;
  for (const target of targets) {
    const dx = x < target.x ? target.x - x : x > target.x + target.width ? x - target.x - target.width : 0;
    const dy = y < target.y ? target.y - y : y > target.y + target.height ? y - target.y - target.height : 0;
    const score = dx * dx + dy * dy;
    if (dx <= 20 && dy <= 20 && score < distance) { best = target; distance = score; }
  }
  return best;
}
