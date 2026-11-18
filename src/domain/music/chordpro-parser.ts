import { parseChord } from './chord-parser';
import type { ChordSegment, ParsedChordLine, ParsedSong, ParseIssue } from './types';

export function parseChordPro(source: string): ParsedSong {
  const issues: ParseIssue[] = [];
  const lines: ParsedChordLine[] = [];
  for (const [index, text] of source.replace(/\r\n?/g, '\n').split('\n').entries()) {
    const directive = /^\s*\{([^}:]+)(?::\s*(.*?))?\}\s*$/.exec(text);
    if (directive) {
      const name = directive[1]?.toLowerCase();
      if (name === 'comment' || name === 'c' || name === 'start_of_chorus' || name === 'soc' || name === 'start_of_verse' || name === 'sov') {
        lines.push({ type: 'section', sectionTitle: directive[2] || (name === 'soc' || name === 'start_of_chorus' ? 'Coro' : 'Estrofa'), segments: [] });
      } else if (!['title', 't', 'artist', 'subtitle', 'st', 'key', 'end_of_chorus', 'eoc', 'end_of_verse', 'eov'].includes(name ?? '')) {
        issues.push({ line: index + 1, message: `Unsupported directive: ${name}` });
        lines.push({ type: 'lyric', segments: [{ chord: null, lyric: text }] });
      }
      continue;
    }
    const segments: ChordSegment[] = [];
    let chord: string | null = null;
    let cursor = 0;
    for (const match of text.matchAll(/\[([^\]\n]*)\]/g)) {
      const symbol = match[1] ?? '';
      if (!parseChord(symbol)) {
        issues.push({ line: index + 1, message: `Invalid chord: ${symbol}` });
        continue;
      }
      const start = match.index;
      if (start > cursor || chord !== null) segments.push({ chord, lyric: text.slice(cursor, start) });
      chord = symbol;
      cursor = start + match[0].length;
    }
    if (cursor < text.length || chord !== null || segments.length === 0) {
      segments.push({ chord, lyric: text.slice(cursor) });
    }
    if (/\[[^\]]*$/.test(text)) issues.push({ line: index + 1, message: 'Unclosed chord bracket' });
    lines.push({ type: 'lyric', segments });
  }
  return { lines, issues };
}

export function extractLyrics(source: string): string {
  return parseChordPro(source).lines
    .filter((line) => line.type === 'lyric')
    .map((line) => line.segments.map((segment) => segment.lyric).join(''))
    .join('\n');
}
