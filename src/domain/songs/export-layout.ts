import type { ParsedChordLine } from '../music/types';
import { anchorRow, lyricContent, stackChordLabels, wrapLyrics } from '../music/lyric-layout';

export interface ExportSong { title: string; artist: string; keyLabel: string; lines: readonly ParsedChordLine[]; showBeats?: boolean }
export interface ExportRow { text: string; chord: string; chordRows?: readonly string[]; kind: 'title' | 'meta' | 'section' | 'lyric' }
export function rowChordLines(row: ExportRow): readonly string[] { return row.chordRows ?? (row.chord ? [row.chord] : []); }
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
    const available = Math.max(1, columns - prefix.length);
    const content = lyricContent(line.segments, song.showBeats);
    if (!content.text.trim() && content.anchors.length) {
      for (const part of wrap(content.anchors.map((anchor) => anchor.label).join('  '), available)) {
        const chord = prefix + part.trimEnd(); push({ text: '', chord, chordRows: [chord], kind: 'lyric' });
      }
      return;
    }
    const lyrics = wrapLyrics(content.text, available);
    lyrics.forEach((row, index) => {
      const anchors = content.anchors.filter((anchor) => anchorRow(lyrics, anchor.offset) === index);
      const chunks = anchors.map((anchor) => wrap(anchor.label, available));
      const layout = stackChordLabels(anchors.map((anchor, labelIndex) => ({ label: anchor.label,
        x: Math.max(0, anchor.offset - row.start), width: Math.max(...chunks[labelIndex]!.map((part) => part.length)), height: chunks[labelIndex]!.length })), available, 1);
      const tracks = Array.from({ length: layout.height }, () => Array.from({ length: available }, () => ' '));
      layout.labels.forEach((label, labelIndex) => chunks[labelIndex]!.forEach((part, partIndex) => {
        for (let character = 0; character < part.length; character++) tracks[label.top + partIndex]![label.x + character] = part[character]!;
      }));
      const chordRows = tracks.map((track) => (prefix + track.join('')).trimEnd());
      if (layout.labels.some((label) => label.x !== label.anchorX)) {
        const markers = Array.from({ length: available }, () => ' ');
        for (const label of layout.labels) if (label.x !== label.anchorX) markers[Math.min(available - 1, label.anchorX)] = '│';
        chordRows.push((prefix + markers.join('')).trimEnd());
      }
      push({ text: prefix + row.text.trimEnd(), chord: chordRows[0] ?? '', chordRows, kind: 'lyric' });
    });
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
      const units = rowChordLines(row).length + 1;
      if (units > capacity) throw new Error('A chord block exceeds page height');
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
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{size:595pt 842pt;margin:0}html,body{margin:0;padding:0;background:white}.page{width:595pt;height:842pt;box-sizing:border-box;padding:32pt;position:relative;break-after:page;page-break-after:always;overflow:hidden}.page:last-child{break-after:auto;page-break-after:auto}</style></head><body>${pages.map((page, index) => `<section class="page">${page.rows.map((row) => `${rowChordLines(row).map((line) => pre(line, '#8A4B24', true)).join('')}${pre(row.text, row.kind === 'meta' ? '#666666' : '#201810', row.kind === 'title' || row.kind === 'section')}`).join('')}<div style="position:absolute;bottom:20pt;left:32pt;font:10pt monospace;color:#666">Cancionero · ${index + 1}/${pages.length}</div></section>`).join('')}</body></html>`;
}
