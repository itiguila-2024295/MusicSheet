import type { ExportFonts, ExportPage, ExportRow } from './export-layout';

export const PAGE_WIDTH = 595;
export const PAGE_HEIGHT = 842;
export const SHEET = { margin: 32, contentTop: 82, contentBottom: 60, ink: '#2B1D14', mute: '#7A6757', accent: '#8A4B24', line: '#E6DCCD', soft: '#F6F0E8' } as const;
export function rowChordLines(row: ExportRow): readonly string[] { return row.chordRows ?? (row.chord ? [row.chord] : []); }
export function exportRowFontSize(kind: ExportRow['kind'], fontSize: number): number {
  return kind === 'title' ? Math.max(20, fontSize * 1.65) : kind === 'meta' ? fontSize * 0.85 : kind === 'section' ? fontSize * 0.95 : fontSize;
}
export function exportRowHeight(row: ExportRow, fontSize: number): number {
  return row.kind === 'title' ? exportRowFontSize('title', fontSize) * 1.2 + 6 : row.kind === 'section' ? fontSize * 1.5 + 12 : row.kind === 'meta' ? fontSize * 1.5 : (rowChordLines(row).length + 1) * fontSize * 1.5 + 4;
}
export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export function exportHeaderLabel(page: ExportPage): string { return page.repeatContinuesBefore ? 'CONTINÚA LA REPETICIÓN' : page.continuation ? 'CONTINUACIÓN' : 'LETRA Y ACORDES'; }
export function exportFooterLabel(page: ExportPage): string { return page.repeatContinuesAfter ? 'La repetición continúa en la página siguiente' : 'ChartBook · Repertorio'; }

const logo = '<svg width="24" height="24" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="#7A3F1C"/><g transform="translate(2 3)"><rect x="18" y="26" width="24" height="68" rx="6" fill="#F7EFE3"/><rect x="74" y="26" width="24" height="68" rx="6" fill="#F7EFE3"/><rect x="46" y="26" width="24" height="68" rx="6" fill="#E3B26A"/><rect x="35" y="22" width="18" height="42" rx="5" fill="#7A3F1C" stroke="#7A3F1C" stroke-width="4"/><rect x="63" y="22" width="18" height="42" rx="5" fill="#7A3F1C" stroke="#7A3F1C" stroke-width="4"/><rect x="37" y="24" width="14" height="38" rx="4" fill="#4A2410"/><rect x="65" y="24" width="14" height="38" rx="4" fill="#4A2410"/></g></svg>';

export function songPagesHtml(pages: readonly ExportPage[], fontSize: number, fonts?: ExportFonts): string {
  const fontFaces = fonts ? Object.entries(fonts).map(([name, data]) => {
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) throw new Error('Invalid embedded font');
    return `@font-face{font-family:${name === 'title' ? 'SheetTitle' : 'SheetUI'};src:url(data:font/ttf;base64,${data}) format('truetype');font-weight:${name === 'title' ? 600 : 400}}`;
  }).join('') : '';
  const rowHtml = (row: ExportRow) => {
    const size = exportRowFontSize(row.kind, fontSize);
    const chords = rowChordLines(row).map((line) => `<pre class="chord" style="height:${fontSize * 1.5}pt;line-height:${fontSize * 1.5}pt;font-size:${fontSize}pt">${escapeHtml(line)}</pre>`).join('');
    return `<div class="row ${row.kind}" style="height:${exportRowHeight(row, fontSize)}pt">${chords}<pre style="font-size:${size}pt;line-height:${row.kind === 'lyric' ? fontSize * 1.5 : size * 1.2}pt">${escapeHtml(row.text) || ' '}</pre></div>`;
  };
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fontFaces}
@page{size:595pt 842pt;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:white;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:595pt;height:842pt;position:relative;break-after:page;page-break-after:always;overflow:hidden;border-top:4pt solid ${SHEET.accent}}.page:last-child{break-after:auto;page-break-after:auto}
header{position:absolute;top:22pt;left:32pt;right:32pt;height:38pt;border-bottom:1pt solid ${SHEET.line};display:flex;align-items:flex-start;gap:9pt;font:600 15pt SheetTitle,Georgia,serif;color:${SHEET.ink}}header svg{width:24pt;height:24pt}header span{padding-top:4pt}header small{margin-left:auto;max-width:310pt;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;padding-top:8pt;font:8pt SheetUI,Arial,sans-serif;color:${SHEET.mute};letter-spacing:1pt}
.content{position:absolute;top:${SHEET.contentTop}pt;left:32pt;right:32pt}.row{overflow:hidden}pre{margin:0;white-space:pre;font-family:monospace;font-weight:400;color:${SHEET.ink}}.chord{color:${SHEET.accent};font-weight:700}.title pre{font-family:SheetTitle,Georgia,serif;font-weight:600}.meta pre{font-family:SheetUI,Arial,sans-serif;color:${SHEET.mute}}.section{background:${SHEET.soft};border-left:3pt solid ${SHEET.accent};padding:5pt 10pt;margin:0}.section pre{font-family:SheetUI,Arial,sans-serif;font-weight:600;color:${SHEET.accent}}
footer{position:absolute;bottom:22pt;left:32pt;right:32pt;border-top:1pt solid ${SHEET.line};padding-top:9pt;display:flex;justify-content:space-between;font:8pt SheetUI,Arial,sans-serif;color:${SHEET.mute}}footer b{font-weight:400;font-variant-numeric:tabular-nums}
</style></head><body>${pages.map((page, index) => `<section class="page"><header>${logo}<span>ChartBook</span><small>${escapeHtml(exportHeaderLabel(page))}</small></header><div class="content">${page.continuation ? `<div style="position:absolute;top:-16pt;font:8pt SheetUI,Arial,sans-serif;color:${SHEET.mute};max-width:531pt;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${escapeHtml(page.songTitle)}</div>` : ''}${page.rows.map(rowHtml).join('')}</div><footer><span>${escapeHtml(exportFooterLabel(page))}</span><b>${index + 1} / ${pages.length}</b></footer></section>`).join('')}</body></html>`;
}
