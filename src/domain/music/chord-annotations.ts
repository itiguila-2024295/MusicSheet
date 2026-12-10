import { parseChord } from './chord-parser';
import type { ChordSegment } from './types';

export type AnnotatedChord = Omit<ChordSegment, 'lyric'> & { chord: string };
export function parseAnnotatedChord(source: string): AnnotatedChord | null {
  const [chord, ...fields] = source.split('|');
  if (!chord || !parseChord(chord)) return null;
  const result: { chord: string; beats?: number; hits?: number; annotation?: string; alternative?: string } = { chord };
  const seen = new Set<string>();
  for (const field of fields) {
    const split = field.indexOf('='); const name = field.slice(0, split); const value = field.slice(split + 1);
    if (split < 1 || seen.has(name)) return null;
    seen.add(name);
    if (name === 'beats' || name === 'hits') {
      if (!/^\d{1,2}$/.test(value) || Number(value) < 1 || Number(value) > 64) return null;
      result[name] = Number(value);
    } else if (name === 'note') {
      if (!value.trim() || value.length > 120 || /[\[\]{}\r\n]/.test(value)) return null;
      result.annotation = value;
    } else if (name === 'alt') {
      if (!parseChord(value)) return null;
      result.alternative = value;
    } else return null;
  }
  return result;
}
export function serializeAnnotatedChord(value: AnnotatedChord): string {
  if (value.annotation && /[|\[\]{}\r\n]/.test(value.annotation)) throw new Error('Invalid chord direction');
  const source = [value.chord, value.beats === undefined ? '' : `beats=${value.beats}`,
    value.hits === undefined ? '' : `hits=${value.hits}`, value.annotation ? `note=${value.annotation}` : '',
    value.alternative ? `alt=${value.alternative}` : ''].filter(Boolean).join('|');
  if (!parseAnnotatedChord(source)) throw new Error('Invalid chord annotation');
  return source;
}
export function chordLabel(segment: ChordSegment, showBeats = false): string {
  if (!segment.chord) return '';
  const note = segment.annotation?.trim();
  // Printed separators belong beside the chord; written directions keep their divider.
  const annotation = !note ? '' : /^[,;:.…\-–—\s]+$/u.test(note)
    ? `${/^[,;:.…]/u.test(note) ? '' : ' '}${note}` : ` · ${segment.annotation}`;
  return `${segment.chord}${segment.hits ? segment.hits <= 8 ? 'x'.repeat(segment.hits) : ` (${segment.hits} golpes)` : ''}${segment.alternative ? ` (o ${segment.alternative})` : ''}${showBeats && segment.beats ? ` · ${segment.beats} t` : ''}${annotation}`;
}
