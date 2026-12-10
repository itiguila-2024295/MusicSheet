import { chordLabel } from './chord-annotations';
import type { ChordSegment } from './types';

export interface LyricAnchorLabel { offset: number; label: string }
export interface LyricRow { start: number; end: number; text: string }
export function lyricContent(segments: readonly ChordSegment[], showBeats = false) {
  let text = ''; const anchors: LyricAnchorLabel[] = [];
  for (const segment of segments) {
    const label = chordLabel(segment, showBeats);
    if (label) anchors.push({ offset: text.length, label });
    text += segment.lyric;
  }
  return { text, anchors };
}
/** Monospaced wrapping for portable exports. Chord widths never enter this calculation. */
export function wrapLyrics(text: string, columns: number): LyricRow[] {
  if (!Number.isInteger(columns) || columns < 1) throw new Error('Invalid text width');
  const rows: LyricRow[] = []; let start = 0;
  while (text.length - start > columns) {
    const space = text.lastIndexOf(' ', start + columns - 1);
    let end = space >= start ? space + 1 : start + columns;
    while (end > start && (/^\p{M}/u.test(text.slice(end)) || /[\uDC00-\uDFFF]/u.test(text[end] ?? ''))) end--;
    if (end === start) end = start + /^\P{M}\p{M}*|^\p{M}+/u.exec(text.slice(start))![0].length;
    rows.push({ start, end, text: text.slice(start, end) }); start = end;
  }
  rows.push({ start, end: text.length, text: text.slice(start) }); return rows;
}
