import type { ParsedChordLine, SongMetadata, SongMetadataField } from './types';

const labels: Record<SongMetadataField, string> = { time: 'Compás', tempo: 'Tempo', year: 'Año' };
const speed = /\b(?:lento|lenta|moderado|moderada|rápido|rápida|rapido|rapida)\b/iu;

/** Read only numeric header data, never free-form performance directions. */
export function parseLegacySongMetadata(text: string): SongMetadata | null {
  let rest = text.trim();
  if (!/^(?:(?:tiempo|tempo|compás|compas|año|ano)\s*:|\d{1,2}\s*\/\s*(?:2|4|8|16|32)\b|¾)/iu.test(rest)) return null;
  const metadata: Partial<Record<SongMetadataField, string>> = {};
  const year = /\b(?:año|ano)\s*:\s*(\d{4})\b/iu.exec(rest);
  if (year) { metadata.year = year[1]!; rest = rest.replace(year[0], ' '); }
  const meter = /(?<![\d/])(\d{1,2})\s*\/\s*(2|4|8|16|32)(?![\d/])/u.exec(rest);
  if (meter && Number(meter[1]) > 0 && Number(meter[1]) <= 32) {
    metadata.time = `${Number(meter[1])}/${Number(meter[2])}`;
    rest = rest.replace(meter[0], ' ');
  } else if (rest.includes('¾')) { metadata.time = '3/4'; rest = rest.replace('¾', ' '); }
  rest = rest.replace(/\b(?:tiempo|tempo|compás|compas)\s*:/giu, ' ');
  const description = speed.exec(rest);
  if (description) rest = rest.replace(description[0], ' ');
  const bpm = /(?<!\d)\/?\d{1,3}(?:\s*[-–/]\s*\d{1,3})?(?!\d)/u.exec(rest);
  if (bpm) rest = rest.replace(bpm[0], ' ');
  // Leftover words mean this is a direction, not a header to remove from the sheet.
  if (rest.replace(/[\s=·.,;:\-–—]/gu, '')) return null;
  if (bpm || description) metadata.tempo = [bpm?.[0].replace(/\s+/gu, ''), description?.[0]].filter(Boolean).join(' · ');
  return metadata;
}

export function metadataDirective(name: string, value: string): { field: SongMetadataField; value: string } | null {
  if (name !== 'time' && name !== 'tempo' && name !== 'year') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 120 || /[\[\]{}\r\n]/u.test(trimmed)) return null;
  if (name === 'time' && !/^\d{1,2}\/(?:2|4|8|16|32)$/u.test(trimmed)) return null;
  if (name === 'time' && (Number(trimmed.split('/')[0]) < 1 || Number(trimmed.split('/')[0]) > 32)) return null;
  if (name === 'year' && !/^\d{4}$/u.test(trimmed)) return null;
  return { field: name, value: trimmed };
}

export function songMetadataLabel(metadata: SongMetadata): string {
  return (['time', 'tempo', 'year'] as const).flatMap((field) => metadata[field] ? [`${labels[field]} ${metadata[field]}`] : []).join(' · ');
}

/** Split presentation data without changing saved ChordPro or parsed chord anchors. */
export function splitSongMetadata(source: readonly ParsedChordLine[]): { metadata: SongMetadata; lines: readonly ParsedChordLine[] } {
  const metadata: Partial<Record<SongMetadataField, string>> = {};
  const lines: ParsedChordLine[] = [];
  let sung = false;
  let depth = 0;
  for (const line of source) {
    if (line.type === 'section' && line.repeatBoundary) {
      depth += line.repeatBoundary.type === 'start' ? 1 : -1;
    }
    const fields = !sung && !depth && line.type === 'section' && !line.repeatBoundary
      ? line.metadata ? { [line.metadata.field]: line.metadata.value } : parseLegacySongMetadata(line.sectionTitle) : null;
    if (fields && Object.entries(fields).every(([key, value]) => !metadata[key as SongMetadataField] || metadata[key as SongMetadataField] === value)) {
      Object.assign(metadata, fields);
      continue;
    }
    lines.push(line);
    if (line.type === 'lyric' && line.segments.some((segment) => segment.lyric.trim())) sung = true;
  }
  return { metadata, lines };
}
