import type { ParsedChordLine } from '../music/types';
import { chordFlowGroups, layoutChordFlow } from '../music/chord-flow';
import { wrapLyrics } from '../music/lyric-layout';
import { songMetadataLabel, splitSongMetadata } from '../music/song-metadata';
import { PAGE_WIDTH, PAGE_HEIGHT, SHEET, exportRowFontSize, exportRowHeight } from './export-design';
export { PAGE_WIDTH, PAGE_HEIGHT, SHEET, exportRowFontSize, exportRowHeight, rowChordLines, songPagesHtml, escapeHtml, exportHeaderLabel, exportFooterLabel } from './export-design';

export interface ExportSong { title: string; artist: string; keyLabel: string; lines: readonly ParsedChordLine[]; showBeats?: boolean }
export interface ExportRow { text: string; chord: string; chordRows?: readonly string[]; kind: 'title' | 'meta' | 'section' | 'lyric'; repeatGroups?: readonly number[] }
export interface ExportPage { songTitle: string; rows: readonly ExportRow[]; continuation?: boolean; repeatContinuesBefore?: boolean; repeatContinuesAfter?: boolean }
export interface ExportFonts { title: string; ui: string }

function wrap(text: string, columns: number): string[] {
  const output: string[] = []; let rest = text;
  while (rest.length > columns) {
    const space = rest.lastIndexOf(' ', columns);
    const boundary = space > Math.floor(columns / 2) ? space + 1 : columns;
    output.push(rest.slice(0, boundary)); rest = rest.slice(boundary);
  }
  output.push(rest); return output;
}
interface RepeatRange { id: number; count: number; depth: number; first: number; last: number }
function repeatRanges(lines: readonly ParsedChordLine[]): { ranges: RepeatRange[]; empty: Map<number, number[]> } {
  const ranges: RepeatRange[] = []; const empty = new Map<number, number[]>();
  const stack: RepeatRange[] = []; let id = 0;
  lines.forEach((line, index) => {
    if (line.type === 'section' && line.repeatBoundary) {
      if (line.repeatBoundary.type === 'start') stack.push({ id: id++, count: line.repeatBoundary.count, depth: stack.length + 1, first: -1, last: -1 });
      else {
        const block = stack.pop();
        if (block && block.first >= 0) ranges.push(block);
        else if (block) empty.set(index, [...(empty.get(index) ?? []), block.count]);
      }
    } else if (line.type === 'lyric' && line.segments.some((segment) => segment.chord || segment.lyric.trim())) {
      for (const block of stack) { if (block.first < 0) block.first = index; block.last = index; }
    }
  });
  return { ranges, empty };
}
export function exportRows(song: ExportSong, columns: number, fontSize = 12): ExportRow[] {
  const rows: ExportRow[] = [];
  const push = (row: ExportRow) => { if (rows.length >= 5000) throw new Error('Export exceeds 100 pages'); rows.push(row); };
  const add = (text: string, kind: ExportRow['kind'], width = columns) => wrap(text, width).forEach((line) => push({ text: line, chord: '', kind }));
  add(song.title, 'title', Math.max(1, Math.floor(columns * fontSize / exportRowFontSize('title', fontSize))));
  if (song.artist) add(song.artist, 'meta');
  add(song.keyLabel, 'meta');
  const presentation = splitSongMetadata(song.lines);
  const details = songMetadataLabel(presentation.metadata);
  if (details) add(details, 'meta');
  add('', 'meta');
  const { ranges, empty } = repeatRanges(presentation.lines);
  presentation.lines.forEach((line, lineIndex) => {
    const active = ranges.filter((block) => block.first <= lineIndex && block.last >= lineIndex).sort((a, b) => a.depth - b.depth);
    if (line.type === 'section') {
      if (!line.repeatBoundary) {
        const first = rows.length; add(line.sectionTitle, 'section');
        for (let index = first; index < rows.length; index++) rows[index] = { ...rows[index]!, repeatGroups: active.map((block) => block.id) };
      }
      else for (const count of empty.get(lineIndex) ?? []) add(`[ ] ×${count}`, 'lyric');
      return;
    }
    const depth = Math.max(0, ...active.map((block) => block.depth));
    const indent = '  '.repeat(depth);
    const openings = active.filter((block) => block.first === lineIndex);
    const suffix = active.filter((block) => block.last === lineIndex).reverse().map((block) => ` ] ×${block.count}`).join('');
    const available = Math.max(1, columns - indent.length - suffix.length);
    const groups = chordFlowGroups(line.segments, song.showBeats);
    const parts = (text: string) => wrapLyrics(text, available).map((row) => row.text);
    const flow = layoutChordFlow(groups, (text) => Math.max(0, ...parts(text).map((part) => part.length)), available, 1);
    const firstRow = rows.length;
    for (const row of flow) {
      const chordHeight = Math.max(0, ...row.cells.map((cell) => cell.label ? parts(cell.label).length : 0));
      const lyricHeight = Math.max(1, ...row.cells.map((cell) => parts(cell.lyric).length));
      const tracks = Array.from({ length: chordHeight + lyricHeight }, () => Array.from({ length: available }, () => ' '));
      for (const cell of row.cells) {
        for (const [text, top] of [[cell.label, 0], [cell.lyric, chordHeight]] as const) {
          if (!text) continue;
          parts(text).forEach((part, rowIndex) => {
            for (let index = 0; index < part.length; index++) tracks[top + rowIndex]![cell.x + index] = part[index]!;
          });
        }
      }
      const chordRows = tracks.slice(0, chordHeight).map((track) => (indent + track.join('')).trimEnd());
      tracks.slice(chordHeight).forEach((track, index) => push({ text: (indent + track.join('')).trimEnd(), chord: index ? '' : chordRows[0] ?? '', chordRows: index ? [] : chordRows, kind: 'lyric', repeatGroups: active.map((block) => block.id) }));
    }
    if (rows.length === firstRow) push({ text: indent, chord: '', kind: 'lyric', repeatGroups: active.map((block) => block.id) });
    if (openings.length) {
      const first = rows[firstRow]!; const prefix = indent.split('');
      for (const block of openings) prefix[(block.depth - 1) * 2] = '[';
      rows[firstRow] = { ...first, text: prefix.join('') + first.text.slice(indent.length) };
    }
    if (suffix) { const last = rows[rows.length - 1]!; rows[rows.length - 1] = { ...last, text: last.text.trimEnd() + suffix }; }
  });
  return rows;
}
export function paginateSongs(songs: readonly ExportSong[], fontSize: number): ExportPage[] {
  if (![10, 12, 14, 16].includes(fontSize) || !songs.length || songs.length > 50) throw new Error('Invalid export options');
  const columns = Math.floor((PAGE_WIDTH - SHEET.margin * 2) / (fontSize * 0.63));
  const capacity = PAGE_HEIGHT - SHEET.contentTop - SHEET.contentBottom;
  const pages: ExportPage[] = [];
  songs.forEach((song) => {
    const source = exportRows(song, columns, fontSize);
    const sums = [0]; source.forEach((row) => sums.push(sums[sums.length - 1]! + exportRowHeight(row, fontSize)));
    const bounds = new Map<number, { first: number; last: number }>();
    source.forEach((row, index) => row.repeatGroups?.forEach((id) => { const bound = bounds.get(id); if (bound) bound.last = index; else bounds.set(id, { first: index, last: index }); }));
    let rows: ExportRow[] = []; let used = 0; let continuation = false; let firstIndex = 0;
    const flush = (nextIndex: number) => {
      if (!rows.length) return;
      const sharedBefore = rows[0]!.repeatGroups?.some((id) => source[firstIndex - 1]?.repeatGroups?.includes(id)) ?? false;
      const sharedAfter = rows[rows.length - 1]!.repeatGroups?.some((id) => source[nextIndex]?.repeatGroups?.includes(id)) ?? false;
      pages.push({ songTitle: song.title, rows, continuation, repeatContinuesBefore: sharedBefore, repeatContinuesAfter: sharedAfter });
      if (pages.length > 100) throw new Error('Export exceeds 100 pages');
      rows = []; used = 0; continuation = true; firstIndex = nextIndex;
    };
    source.forEach((row, index) => {
      const height = exportRowHeight(row, fontSize);
      if (height > capacity) throw new Error('A chord block exceeds page height');
      const starting = (row.repeatGroups ?? []).filter((id) => bounds.get(id)!.first === index);
      const keepHeight = Math.max(height, ...starting.map((id) => { const bound = bounds.get(id)!; const total = sums[bound.last + 1]! - sums[index]!; return total <= capacity ? total : height; }));
      const sectionNext = row.kind === 'section' && source[index + 1] ? exportRowHeight(source[index + 1]!, fontSize) : 0;
      if (used + Math.max(keepHeight, height + sectionNext) > capacity) {
        const previous = rows[rows.length - 1];
        if (starting.length && previous?.kind === 'section' && keepHeight + exportRowHeight(previous, fontSize) <= capacity) {
          rows.pop(); flush(index - 1); rows.push(previous); used = exportRowHeight(previous, fontSize);
        } else flush(index);
      }
      rows.push(row); used += height;
    });
    flush(source.length);
  });
  return pages;
}
