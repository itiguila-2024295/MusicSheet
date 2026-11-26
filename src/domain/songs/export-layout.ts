import type { ParsedChordLine } from '../music/types';
import { chordLabel } from '../music/chord-annotations';

export interface ExportSong { title: string; artist: string; keyLabel: string; lines: readonly ParsedChordLine[]; showBeats?: boolean }
export interface ExportRow { text: string; chord: string; kind: 'title' | 'meta' | 'section' | 'lyric' }
export interface ExportPage { songTitle: string; rows: readonly ExportRow[] }
export const PAGE_WIDTH = 595;
export const PAGE_HEIGHT = 842;
function wrap(text: string, columns: number): string[] {
  const output: string[] = []; let rest = text;
  while (rest.length > columns) {
    const space = rest.lastIndexOf(' ', columns);
    const boundary = space > Math.floor(columns / 2) ? space + 1 : columns;
    output.push(rest.slice(0, boundary)); rest = rest.slice(boundary);
  }
  output.push(rest); return output;
}
export function exportRows(song: ExportSong, columns: number): ExportRow[] {
  const rows: ExportRow[] = [];
  const push = (row: ExportRow) => { if (rows.length >= 5000) throw new Error('Export exceeds 100 pages'); rows.push(row); };
  const add = (text: string, kind: ExportRow['kind']) => wrap(text, columns).forEach((line) => push({ text: line, chord: '', kind }));
  add(song.title, 'title'); if (song.artist) add(song.artist, 'meta'); add(song.keyLabel, 'meta'); add('', 'meta');
  song.lines.forEach((line) => {
    if (line.type === 'section') { add(line.sectionTitle, 'section'); return; }
    const prefix = line.repeatDepth ? '│ ' : '';
    let lyric = prefix; let chord = prefix;
    const flush = () => { push({ text: lyric.trimEnd(), chord: chord.trimEnd(), kind: 'lyric' }); lyric = prefix; chord = prefix; };
    line.segments.forEach((segment) => {
      const words = segment.lyric.match(/\S+\s*|\s+/gu) ?? [''];
      words.forEach((word, index) => {
        const fragments = wrap(word, columns);
        fragments.forEach((fragment, fragmentIndex) => {
          let marker = index === 0 && fragmentIndex === 0 ? chordLabel(segment, song.showBeats) : '';
          if (marker.length > columns) {
            if (lyric || chord) flush();
            wrap(marker, columns).forEach((part) => push({ text: '', chord: part, kind: 'lyric' })); marker = '';
          }
          const width = Math.max(fragment.length, marker.length + (marker && !segment.lyric.trim() ? 2 : 0));
          if (lyric.length + width > columns && lyric.length) flush();
          chord += marker.padEnd(width); lyric += fragment.padEnd(width);
          if (fragmentIndex < fragments.length - 1) flush();
        });
      });
    });
    flush();
  });
  return rows;
}
export function paginateSongs(songs: readonly ExportSong[], fontSize: number): ExportPage[] {
  if (![10, 12, 14, 16].includes(fontSize) || !songs.length || songs.length > 50) throw new Error('Invalid export options');
  const columns = Math.floor((PAGE_WIDTH - 64) / (fontSize * 0.63));
  const capacity = Math.floor((PAGE_HEIGHT - 92) / (fontSize * 1.5));
  const pages: ExportPage[] = [];
  songs.forEach((song) => {
    let rows: ExportRow[] = []; let used = 0;
    for (const row of exportRows(song, columns)) {
      const units = row.chord ? 2 : 1;
      if (used + units > capacity) { pages.push({ songTitle: song.title, rows }); rows = []; used = 0; }
      rows.push(row); used += units;
      if (pages.length >= 100) throw new Error('Export exceeds 100 pages');
    }
    if (rows.length) pages.push({ songTitle: song.title, rows });
  });
  if (pages.length > 100) throw new Error('Export exceeds 100 pages');
  return pages;
}
export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export function songPagesHtml(pages: readonly ExportPage[], fontSize: number): string {
  const lineHeight = fontSize * 1.5;
  const pre = (text: string, color: string, bold: boolean) => `<pre style="margin:0;height:${lineHeight}pt;line-height:${lineHeight}pt;font-family:monospace;font-size:${fontSize}pt;color:${color};font-weight:${bold ? 700 : 400};white-space:pre">${escapeHtml(text) || ' '}</pre>`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:595pt 842pt;margin:0}html,body{margin:0;padding:0;background:white}.page{width:595pt;height:842pt;box-sizing:border-box;padding:32pt;position:relative;break-after:page;page-break-after:always;overflow:hidden}.page:last-child{break-after:auto;page-break-after:auto}</style></head><body>${pages.map((page, index) => `<section class="page">${page.rows.map((row) => `${row.chord ? pre(row.chord, '#8A4B24', true) : ''}${pre(row.text, row.kind === 'meta' ? '#666666' : '#201810', row.kind === 'title' || row.kind === 'section')}`).join('')}<div style="position:absolute;bottom:20pt;left:32pt;font:10pt monospace;color:#666">Cancionero · ${index + 1}/${pages.length}</div></section>`).join('')}</body></html>`;
}
