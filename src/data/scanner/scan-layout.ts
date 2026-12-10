import { z } from 'zod';
import { parseChord } from '../../domain/music/chord-parser';
import { serializeAnnotatedChord } from '../../domain/music/chord-annotations';
import { parseChordPro } from '../../domain/music/chordpro-parser';
import { songDraftSchema } from '../validation/song-schema';

// Validate the envelope strictly; isolate recognition errors for manual review.
export const scanLayoutSchema = z.object({
  title: z.string(), artist: z.string(), originalKey: songDraftSchema.shape.originalKey,
  lines: z.array(z.object({ kind: z.enum(['lyric', 'instrumental', 'section', 'annotation', 'repeat_start', 'repeat_end']),
    text: z.string().max(10000).nullish().transform((value) => value ?? ''),
    chords: z.array(z.unknown()).max(100).default([]), repeatCount: z.unknown().optional() })).max(3000),
  warnings: z.array(z.string().max(500)).max(100).nullish().transform((value) => value ?? []),
});
const recognizedChord = z.object({ symbol: z.string().trim().min(1).max(100), anchor: z.unknown().optional(),
  occurrence: z.unknown().optional(), beats: z.unknown().optional(), hits: z.unknown().optional(),
  note: z.unknown().optional(), alternative: z.unknown().optional() });

/** Printed delimiters remain visible text, never executable ChordPro. */
function literal(text: string): string {
  return text.replace(/[\[\]{}|\r\n]/g, (character) => ({ '[': '［', ']': '］', '{': '｛', '}': '｝', '|': '｜', '\r': ' ', '\n': ' ' })[character]!);
}
function count(value: unknown, minimum = 1): number | undefined {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^\d{1,2}$/.test(value))) return undefined;
  const number = Number(value);
  return Number.isInteger(number) && number >= minimum && number <= 64 ? number : undefined;
}
function normalized(text: string) {
  let value = ''; const positions: number[] = [];
  for (const match of text.matchAll(/\s+|\P{M}\p{M}*|\p{M}+/gu)) {
    const part = /^\s+$/.test(match[0]) ? ' ' : match[0].normalize('NFC').toLocaleLowerCase('es');
    value += part; for (let index = 0; index < part.length; index++) positions.push(match.index);
  }
  return { value, positions };
}
function occurrences(text: string, anchor: string): number[] {
  const output: number[] = []; let at = text.indexOf(anchor);
  while (at >= 0 && output.length <= 1000) { output.push(at); at = text.indexOf(anchor, at + Math.max(1, anchor.length)); }
  return output;
}

export function convertScanLayout(input: unknown) {
  const value = scanLayoutSchema.parse(input);
  const warnings: string[] = []; let omittedWarnings = 0;
  const warn = (message: string) => { if (warnings.length < 99) warnings.push(message); else omittedWarnings++; };
  value.warnings.map((message) => message.trim()).filter(Boolean).forEach(warn);
  const lines: string[] = []; const repeats: { index: number; count: number | undefined }[] = [];
  value.lines.forEach((line, index) => {
    const location = `Línea ${index + 1}`; const text = literal(line.text);
    if (text !== line.text) warn(`${location}: se conservaron marcas impresas como texto; revisa la repetición o anotación.`);
    const unrecognized: string[] = [];
    const chords = line.chords.flatMap((raw) => {
      const parsed = recognizedChord.safeParse(raw);
      if (!parsed.success) { warn(`${location}: un acorde tiene un formato no reconocido. Compáralo con la foto.`); return []; }
      const item = parsed.data;
      const match = /^(\d{1,2})?([A-Ga-g][#b♯♭]?.*?)([xX]+)?$/.exec(item.symbol);
      const symbol = match ? match[2]![0]!.toUpperCase() + match[2]!.slice(1).replace(/♯/g, '#').replace(/♭/g, 'b') : item.symbol;
      if (!parseChord(symbol)) {
        warn(`${location}: acorde «${literal(item.symbol)}» no reconocido; se conservó como anotación.`);
        unrecognized.push(`{comment: Acorde por revisar: ${literal(item.symbol)}}`); return [];
      }
      const metadata = (field: unknown, derived: unknown, label: string) => {
        const explicit = count(field); const inferred = count(derived);
        if (field !== undefined && field !== null && field !== '' && explicit === undefined) warn(`${location}: ${label} no válidos; revisa la foto.`);
        if (explicit !== undefined && inferred !== undefined && explicit !== inferred) { warn(`${location}: ${label} contradictorios; no se asignó una cantidad.`); return undefined; }
        return explicit ?? inferred;
      };
      const beats = metadata(item.beats, match?.[1], 'tiempos');
      const hits = metadata(item.hits, match?.[3]?.length, 'golpes');
      if (symbol !== item.symbol) warn(`${location}: se separaron las cifras o marcas de «${literal(item.symbol)}»; revisa sus tiempos y golpes.`);
      const alternativeText = typeof item.alternative === 'string' ? item.alternative.trim().slice(0, 100) : undefined;
      if (item.alternative != null && typeof item.alternative !== 'string') warn(`${location}: alternativa con formato no reconocido; revisa la foto.`);
      const alternative = alternativeText && parseChord(alternativeText) ? alternativeText : undefined;
      if (alternativeText && !alternative) { warn(`${location}: alternativa «${literal(alternativeText)}» pendiente de revisión.`); unrecognized.push(`{comment: Alternativa por revisar: ${literal(alternativeText)}}`); }
      const noteText = typeof item.note === 'string' ? item.note.trim() : undefined;
      if (item.note != null && typeof item.note !== 'string') warn(`${location}: indicación con formato no reconocido; revisa la foto.`);
      const note = noteText ? literal(noteText).slice(0, 120) : undefined;
      if (item.note != null && item.note !== '' && note !== noteText) warn(`${location}: se adaptó una indicación para conservarla como texto seguro.`);
      const token = serializeAnnotatedChord({ chord: symbol, ...(beats ? { beats } : {}), ...(hits ? { hits } : {}),
        ...(note ? { annotation: note } : {}), ...(alternative ? { alternative } : {}) });
      return [{ token, anchor: typeof item.anchor === 'string' && item.anchor.length <= 300 ? item.anchor : undefined, occurrence: item.occurrence }];
    });
    if (line.kind === 'repeat_start') {
      const times = count(line.repeatCount, 2);
      if (!times || repeats.filter((repeat) => repeat.count !== undefined).length >= 4) { warn(`${location}: inicio de repetición pendiente de revisión.`); repeats.push({ index: lines.length, count: undefined }); lines.push('{comment: Inicio de repetición por revisar}'); }
      else { repeats.push({ index: lines.length, count: times }); lines.push(`{start_of_repeat: ${times}}`); }
      if (text.trim()) lines.push(`{comment: ${text}}`);
      if (chords.length) { warn(`${location}: acordes junto a una marca de repetición; revisa su ubicación.`); lines.push(chords.map((item) => `[${item.token}]`).join(' ')); }
    } else if (line.kind === 'repeat_end') {
      if (repeats.length) { const repeat = repeats.pop()!; lines.push(repeat.count ? '{end_of_repeat}' : '{comment: Fin de repetición por revisar}'); }
      else { warn(`${location}: cierre de repetición sin inicio reconocido.`); lines.push('{comment: Fin de repetición por revisar}'); }
      if (text.trim()) lines.push(`{comment: ${text}}`);
      if (chords.length) { warn(`${location}: acordes junto a una marca de repetición; revisa su ubicación.`); lines.push(chords.map((item) => `[${item.token}]`).join(' ')); }
    } else if (line.kind === 'section' || line.kind === 'annotation') {
      if (text.trim()) lines.push(`{comment: ${text}}`);
      if (chords.length) { warn(`${location}: se conservaron acordes independientes junto a la anotación.`); lines.push(chords.map((item) => `[${item.token}]`).join(' ')); }
    } else if (line.kind === 'instrumental' && !text.trim()) {
      lines.push(chords.map((item) => `[${item.token}]`).join(' '));
    } else {
      if (line.kind === 'instrumental') warn(`${location}: la fila instrumental contiene texto; revisa la ubicación de sus acordes.`);
      const pending: string[] = [];
      const placements = chords.flatMap((item, order) => {
        let at: number | undefined; const anchor = item.anchor;
        const occurrence = typeof item.occurrence === 'number' && Number.isInteger(item.occurrence) && item.occurrence >= 0 ? item.occurrence : undefined;
        if (anchor === '') at = text.length;
        else if (anchor) {
          const exact = occurrences(text, literal(anchor));
          if (occurrence !== undefined) at = exact[occurrence];
          if (at === undefined && exact.length === 1) { at = exact[0]; warn(`${location}: se usó la única coincidencia de «${literal(anchor)}»; revisa la posición.`); }
          if (at === undefined && !exact.length) {
            const normalizedText = normalized(text); const normalizedAnchor = normalized(literal(anchor).trim()).value;
            const matches = normalizedAnchor ? occurrences(normalizedText.value, normalizedAnchor) : [];
            if (matches.length === 1) { at = normalizedText.positions[matches[0]!]; warn(`${location}: se normalizaron espacios o mayúsculas de una referencia; revisa la posición.`); }
          }
        }
        if (at === undefined) {
          warn(`${location}: no se pudo ubicar un acorde con certeza; se conservó aparte para colocarlo en el editor.`);
          pending.push(`[${item.token}]`); return [];
        }
        return [{ at, order, token: `[${item.token}]` }];
      }).sort((left, right) => left.at - right.at || left.order - right.order);
      let output = ''; let cursor = 0;
      for (const placement of placements) { output += text.slice(cursor, placement.at) + placement.token; cursor = placement.at; }
      lines.push(output + text.slice(cursor));
      if (pending.length) lines.push('{comment: Acordes con ubicación por revisar}', pending.join(' '));
    }
    lines.push(...unrecognized);
  });
  for (const repeat of repeats) {
    if (repeat.count === undefined) continue;
    lines[repeat.index] = `{comment: Repetir ×${repeat.count}: límite final por revisar}`;
    warn('Una repetición no tenía cierre reconocido; se conservó su indicación sin inventar el final del bloque.');
  }
  if (omittedWarnings) warnings.push(`Hay ${omittedWarnings} avisos adicionales. Revisa la canción completa con la foto.`);
  const chordPro = lines.join('\n');
  if (parseChordPro(chordPro).issues.length) throw new Error('Invalid scanned music structure');
  return { ...songDraftSchema.parse({ ...value, chordPro }), warnings };
}
