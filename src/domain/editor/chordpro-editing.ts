import { parseAnnotatedChord } from '../music/chord-annotations';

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
  if (chord !== null && !parseAnnotatedChord(chord)) throw new Error('Invalid chord');
  const blocked = /\{[^}\n]*\}|\[[^\]\n]*\]/g;
  for (const match of source.matchAll(blocked)) {
    if (offset >= match.index && offset < match.index + match[0].length) throw new Error('Cannot edit inside a directive or chord');
  }
  // Replace only the adjacent chord; preserve preceding instrumental changes.
  let prefix = source.slice(0, offset);
  const previous = /\[([^\]\n]*)\]$/.exec(prefix);
  if (previous && parseAnnotatedChord(previous[1] ?? '')) {
    prefix = prefix.slice(0, previous.index);
  }
  return prefix + (chord === null ? '' : `[${chord}]`) + source.slice(offset);
}

export function insertMusicLine(source: string, line: number, text: string): string {
  const lines = source.split('\n');
  if (!Number.isInteger(line) || line < 0 || line > lines.length) throw new Error('Invalid line');
  lines.splice(line, 0, text); return lines.join('\n');
}
export function wrapRepeat(source: string, first: number, last: number, count: number): string {
  const lines = source.split('\n');
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 0 || last < first || last >= lines.length || !Number.isInteger(count) || count < 2 || count > 64) throw new Error('Invalid repeat range');
  lines.splice(last + 1, 0, '{end_of_repeat}'); lines.splice(first, 0, `{start_of_repeat: ${count}}`);
  return lines.join('\n');
}

export function appendInstrumentalChord(source: string, line: number, chord: string): string {
  if (!parseAnnotatedChord(chord)) throw new Error('Invalid chord');
  const lines = source.split('\n'); const current = lines[line];
  if (current === undefined) throw new Error('Invalid line');
  const onlyChords = current.replace(/\[[^\]\n]*\]/g, '').trim() === '';
  if (!onlyChords) return insertMusicLine(source, line, `[${chord}]`);
  lines[line] = `${current.trimEnd()}${current.trim() ? ' ' : ''}[${chord}]`;
  return lines.join('\n');
}
export function moveChordTo(source: string, start: number, end: number, target: number): string {
  if (!Number.isInteger(start) || !Number.isInteger(end) || !Number.isInteger(target) || start < 0 || end > source.length || end <= start || target < 0 || target > source.length) throw new Error('Invalid chord move');
  const token = source.slice(start, end);
  if (!token.startsWith('[') || !token.endsWith(']') || !parseAnnotatedChord(token.slice(1, -1))) throw new Error('Invalid chord move');
  if (target >= start && target <= end) return source;
  for (const match of source.matchAll(/\{[^}\n]*\}|\[[^\]\n]*\]/g)) {
    if (target >= match.index && target < match.index + match[0].length) throw new Error('Cannot move inside markup');
  }
  const stripped = source.slice(0, start) + source.slice(end);
  const at = target > end ? target - (end - start) : target;
  return stripped.slice(0, at) + token + stripped.slice(at);
}

export function reorderInstrumentalChord(source: string, lineIndex: number, chordIndex: number, direction: -1 | 1): string {
  const lines = source.split('\n'); const line = lines[lineIndex];
  if (line === undefined || line.replace(/\[[^\]\n]*\]/g, '').trim()) throw new Error('Not an instrumental line');
  const tokens = Array.from(line.matchAll(/\[([^\]\n]*)\]/g));
  const first = tokens[Math.min(chordIndex, chordIndex + direction)]; const second = tokens[Math.max(chordIndex, chordIndex + direction)];
  if (!first || !second || !parseAnnotatedChord(first[1] ?? '') || !parseAnnotatedChord(second[1] ?? '')) throw new Error('Invalid instrumental order');
  lines[lineIndex] = line.slice(0, first.index) + second[0] + line.slice(first.index + first[0].length, second.index) + first[0] + line.slice(second.index + second[0].length);
  return lines.join('\n');
}
