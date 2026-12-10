import { parseAnnotatedChord } from './chord-annotations';
import { metadataDirective, songMetadataLabel } from './song-metadata';
import type { ChordSegment, ParsedChordLine, ParsedSong, ParseIssue } from './types';

export function parseChordPro(source: string): ParsedSong {
  const issues: ParseIssue[] = [];
  const lines: ParsedChordLine[] = [];
  let repeatDepth = 0;
  for (const [index, text] of source.replace(/\r\n?/g, '\n').split('\n').entries()) {
    const directive = /^\s*\{([^}:]+)(?::\s*(.*?))?\}\s*$/.exec(text);
    if (directive) {
      const name = directive[1]?.toLowerCase();
      if (name === 'time' || name === 'tempo' || name === 'year') {
        const metadata = metadataDirective(name, directive[2] ?? '');
        if (metadata) lines.push({ type: 'section', sectionTitle: songMetadataLabel({ [metadata.field]: metadata.value }), segments: [], metadata });
        else {
          issues.push({ line: index + 1, message: `Invalid song metadata: ${name}` });
          lines.push({ type: 'lyric', segments: [{ chord: null, lyric: text }] });
        }
        continue;
      }
      if (name === 'start_of_repeat') {
        const count = Number(directive[2]);
        if (!Number.isInteger(count) || count < 2 || count > 64 || repeatDepth >= 4) issues.push({ line: index + 1, message: 'Invalid repeat count or nesting' });
        else { repeatDepth++; lines.push({ type: 'section', sectionTitle: `Repetir ×${count}`, segments: [], repeatDepth, repeatBoundary: { type: 'start', count } }); }
        continue;
      }
      if (name === 'end_of_repeat') {
        if (!repeatDepth) issues.push({ line: index + 1, message: 'Repeat end without start' });
        else { lines.push({ type: 'section', sectionTitle: 'Fin de repetición', segments: [], repeatDepth, repeatBoundary: { type: 'end' } }); repeatDepth--; }
        continue;
      }
      if (name === 'comment' || name === 'c' || name === 'start_of_chorus' || name === 'soc' || name === 'start_of_verse' || name === 'sov') {
        lines.push({ type: 'section', sectionTitle: directive[2] || (name === 'soc' || name === 'start_of_chorus' ? 'Coro' : 'Estrofa'), segments: [] });
      } else if (!['title', 't', 'artist', 'subtitle', 'st', 'key', 'end_of_chorus', 'eoc', 'end_of_verse', 'eov'].includes(name ?? '')) {
        issues.push({ line: index + 1, message: `Unsupported directive: ${name}` });
        lines.push({ type: 'lyric', segments: [{ chord: null, lyric: text }] });
      }
      continue;
    }
    const segments: ChordSegment[] = [];
    let details: ReturnType<typeof parseAnnotatedChord> = null;
    let cursor = 0;
    for (const match of text.matchAll(/\[([^\]\n]*)\]/g)) {
      const symbol = match[1] ?? '';
      const parsed = parseAnnotatedChord(symbol);
      if (!parsed) {
        issues.push({ line: index + 1, message: `Invalid chord: ${symbol}` });
        continue;
      }
      const start = match.index;
      if (start > cursor || details !== null) segments.push({ ...(details ?? { chord: null }), lyric: text.slice(cursor, start) });
      details = parsed;
      cursor = start + match[0].length;
    }
    if (cursor < text.length || details !== null || segments.length === 0) {
      segments.push({ ...(details ?? { chord: null }), lyric: text.slice(cursor) });
    }
    if (/\[[^\]]*$/.test(text)) issues.push({ line: index + 1, message: 'Unclosed chord bracket' });
    lines.push({ type: 'lyric', segments, ...(repeatDepth ? { repeatDepth } : {}) });
  }
  if (repeatDepth) issues.push({ line: source.split('\n').length, message: 'Unclosed repeat block' });
  return { lines, issues };
}

export function extractLyrics(source: string): string {
  return parseChordPro(source).lines
    .filter((line) => line.type === 'lyric')
    .map((line) => line.segments.map((segment) => segment.lyric).join(''))
    .join('\n');
}
