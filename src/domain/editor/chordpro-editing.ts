import { parseChord } from '../music/chord-parser';

export interface LyricAnchor { readonly start: number; readonly end: number; readonly text: string }

/** Keep source offsets: directives and existing chord brackets are never editable lyric targets. */
export function lyricAnchors(source: string): readonly LyricAnchor[] {
  const anchors: LyricAnchor[] = [];
  const pattern = /\{[^}\n]*\}|\[[^\]\n]*\]|[^\s\[\]{}]+/gu;
  for (const match of source.matchAll(pattern)) {
    if (match[0].startsWith('{') || match[0].startsWith('[')) continue;
    anchors.push({ start: match.index, end: match.index + match[0].length, text: match[0] });
  }
  return anchors;
}

export function setChordAt(source: string, offset: number, chord: string | null): string {
  if (!Number.isInteger(offset) || offset < 0 || offset > source.length) throw new RangeError('Invalid lyric offset');
  if (chord !== null && !parseChord(chord)) throw new Error('Invalid chord');
  const blocked = /\{[^}\n]*\}|\[[^\]\n]*\]/g;
  for (const match of source.matchAll(blocked)) {
    if (offset >= match.index && offset < match.index + match[0].length) throw new Error('Cannot edit inside a directive or chord');
  }
  // A run of consecutive chords before this syllable belongs to the same anchor.
  let prefix = source.slice(0, offset);
  let previous = /\[([^\]\n]*)\]$/.exec(prefix);
  while (previous && parseChord(previous[1] ?? '')) {
    prefix = prefix.slice(0, previous.index);
    previous = /\[([^\]\n]*)\]$/.exec(prefix);
  }
  return prefix + (chord === null ? '' : `[${chord}]`) + source.slice(offset);
}
