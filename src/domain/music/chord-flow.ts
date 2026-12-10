import { chordLabel } from './chord-annotations';
import type { ChordSegment } from './types';

export interface FlowPart { lyric: string; label: string }
export interface FlowGroup { parts: FlowPart[]; whitespace: boolean }
export interface FlowCell extends FlowPart { x: number; lyricWidth: number; labelWidth: number }
export interface FlowRow { cells: FlowCell[] }
export type FlowMeasure = (text: string, chord: boolean) => number;

/** Keep whole words together, including their internal chord anchors. */
export function chordFlowGroups(segments: readonly ChordSegment[], showBeats = false): FlowGroup[] {
  const groups: FlowGroup[] = [];
  let word: FlowPart[] = [];
  const flush = () => { if (word.length) groups.push({ parts: word, whitespace: false }); word = []; };
  for (const segment of segments) {
    let label = chordLabel(segment, showBeats);
    if (!segment.lyric) {
      if (label) {
        flush();
        const previous = groups.at(-1);
        if (previous && previous.parts.every((part) => !part.lyric)) previous.parts.push({ lyric: '', label });
        else groups.push({ parts: [{ lyric: '', label }], whitespace: false });
      }
      continue;
    }
    for (const match of segment.lyric.matchAll(/\s+|\S+/gu)) {
      const lyric = match[0];
      if (/^\s/u.test(lyric)) { flush(); groups.push({ parts: [{ lyric, label }], whitespace: !label }); }
      else word.push({ lyric, label });
      label = '';
    }
  }
  flush();
  return groups;
}

/** Chords advance horizontally; only a real collision expands lyric spacing. */
export function layoutChordFlow(groups: readonly FlowGroup[], measure: FlowMeasure, width: number, gap: number): FlowRow[] {
  if (!(width > 0) || gap < 0) throw new Error('Invalid flow dimensions');
  const rows: FlowRow[] = []; let cells: FlowCell[] = []; let x = 0; let chordEnd: number | null = null;
  const flush = () => { if (cells.length) rows.push({ cells }); cells = []; x = 0; chordEnd = null; };
  const place = (parts: readonly FlowPart[], start: number, previousEnd: number | null) => {
    let cursor = start; let end = previousEnd;
    const result = parts.map((part): FlowCell => {
      const lyricWidth = measure(part.lyric, false); const labelWidth = measure(part.label, true);
      if (part.label && end !== null) cursor = Math.max(cursor, end + gap);
      const cell = { ...part, x: cursor, lyricWidth, labelWidth };
      if (part.label) end = cursor + labelWidth;
      cursor += lyricWidth;
      return cell;
    });
    return { cells: result, x: cursor, end, right: Math.max(cursor, end ?? 0) };
  };
  for (const group of groups) {
    if (group.whitespace && (!cells.length || x >= width)) continue;
    let placed = place(group.parts, x, chordEnd);
    if (placed.right > width + 0.01 && cells.length && !group.whitespace) {
      flush(); placed = place(group.parts, 0, null);
    }
    if (placed.right > width + 0.01 && !group.whitespace) {
      // Exceptional long words/sequences may continue at a part boundary.
      for (const part of group.parts) {
        let next = place([part], x, chordEnd);
        if (next.right > width + 0.01 && cells.length) { flush(); next = place([part], 0, null); }
        cells.push(...next.cells); x = next.x; chordEnd = next.end;
      }
    } else { cells.push(...placed.cells); x = placed.x; chordEnd = placed.end; }
  }
  flush(); return rows.length ? rows : [{ cells: [] }];
}
