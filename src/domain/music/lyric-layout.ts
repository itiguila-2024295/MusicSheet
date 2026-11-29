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
/** Map native text wrapping back to original UTF-16 offsets, without padding words. */
export function mapNativeRows(text: string, native: readonly string[]): LyricRow[] {
  let cursor = 0;
  const rows = native.map((part) => {
    const start = text.indexOf(part, cursor);
    if (start < 0 || text.slice(cursor, start).trim()) throw new Error('Native text layout changed content');
    const end = start + part.length; cursor = end;
    return { start, end, text: part };
  });
  if (text.slice(cursor).trim()) throw new Error('Native text layout omitted content');
  return rows.length ? rows : [{ start: 0, end: text.length, text }];
}
export function anchorRow(rows: readonly LyricRow[], offset: number): number {
  for (let index = 0; index < rows.length - 1; index++) if (offset < rows[index]!.end) return index;
  return Math.max(0, rows.length - 1);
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
export interface MeasuredLabel { label: string; x: number; width: number; height: number }
export interface PlacedLabel extends MeasuredLabel { anchorX: number; top: number; lane: number }
/** Place colliding labels in vertical lanes; never change any lyric coordinate. */
export function stackChordLabels(labels: readonly MeasuredLabel[], width: number, gap: number) {
  const lanes: { end: number; height: number }[] = [];
  const placed: (MeasuredLabel & { anchorX: number; lane: number })[] = [];
  for (const label of labels) {
    const labelWidth = Math.min(width, Math.max(0, label.width));
    const anchorX = Math.max(0, Math.min(width, label.x));
    const x = Math.max(0, Math.min(anchorX, width - labelWidth));
    let lane = lanes.findIndex((value) => value.end + gap <= x);
    if (lane < 0) { lane = lanes.length; lanes.push({ end: 0, height: 0 }); }
    lanes[lane] = { end: x + labelWidth, height: Math.max(lanes[lane]!.height, label.height) };
    placed.push({ ...label, width: labelWidth, x, anchorX, lane });
  }
  const height = lanes.reduce((sum, lane) => sum + lane.height, 0);
  return { height, labels: placed.map((label): PlacedLabel => ({ ...label,
    top: height - lanes.slice(0, label.lane + 1).reduce((sum, lane) => sum + lane.height, 0) })) };
}
