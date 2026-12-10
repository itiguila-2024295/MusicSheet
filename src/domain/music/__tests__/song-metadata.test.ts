import { describe, expect, it } from 'vitest';
import { parseChordPro } from '../chordpro-parser';
import { parseLegacySongMetadata, songMetadataLabel, splitSongMetadata } from '../song-metadata';
import { transposeLines } from '../transpose';
import { exportRows } from '../../songs/export-layout';

const present = (source: string) => splitSongMetadata(parseChordPro(source).lines);

describe('compact song metadata', () => {
  it('reads combined legacy headers and separates meter from tempo ranges', () => {
    expect(parseLegacySongMetadata('Tiempo: 4/4 - 155. Año: 1989')).toEqual({ time: '4/4', tempo: '155', year: '1989' });
    expect(parseLegacySongMetadata('Tiempo: = 70/140 Moderado 4/4')).toEqual({ time: '4/4', tempo: '70/140 · Moderado' });
    expect(parseLegacySongMetadata('Tiempo: = /150 Rápido 4/4')).toEqual({ time: '4/4', tempo: '/150 · Rápido' });
    expect(parseLegacySongMetadata('Tiempo: 6/8 - 195. Moderado')).toEqual({ time: '6/8', tempo: '195 · Moderado' });
    expect(parseLegacySongMetadata('Tiempo: =')).toEqual({});
    expect(parseLegacySongMetadata('Tiempo: 4/4 = .')).toEqual({ time: '4/4' });
    expect(parseLegacySongMetadata('Tiempo: libre hasta entrar el coro')).toBeNull();
    expect(parseLegacySongMetadata('Subir a la tonalidad de Sol menor')).toBeNull();
  });

  it('keeps musical content identical for legacy comments and explicit directives', () => {
    const body = '{comment: Introducción}\n[G] [D]\n{comment: Parte 1}\n[G]Cantar';
    const old = present(`{comment: Tiempo: 4/4 - 155. Año: 1989}\n${body}`);
    const updated = present(`{time: 4/4}\n{tempo: 155}\n{year: 1989}\n${body}`);
    expect(updated).toEqual(old);
    expect(songMetadataLabel(updated.metadata)).toBe('Compás 4/4 · Tempo 155 · Año 1989');
    expect(updated.lines).toEqual(parseChordPro(body).lines);
  });

  it('preserves tempo changes, repeat directions and conflicting data inside the sheet', () => {
    const body = '{start_of_repeat: 2}\n{comment: Tiempo: 3/4 - 90}\n[G]Cantar\n{end_of_repeat}\n{tempo: 120}';
    const result = present(`{time: 4/4}\n{time: 3/4}\n${body}`);
    expect(result.metadata).toEqual({ time: '4/4' });
    expect(result.lines).toEqual(parseChordPro(`{time: 3/4}\n${body}`).lines);
  });

  it('does not remove invalid directives or alter metadata when transposing', () => {
    expect(parseChordPro('{time: 70/140}\n{year: desconocido}').issues).toHaveLength(2);
    const parsed = parseChordPro('{time: 4/4}\n{tempo: 155}\n{year: 1989}\n[G]Cantar');
    const shifted = transposeLines(parsed.lines, { originalKey: { tonic: 'G', mode: 'major' }, soundingKey: { tonic: 'A', mode: 'major' }, capoOffset: 0, notation: 'american' });
    expect(splitSongMetadata(shifted).metadata).toEqual(present('{time: 4/4}\n{tempo: 155}\n{year: 1989}').metadata);
    expect(shifted.at(-1)?.segments[0]?.chord).toBe('A');
  });

  it('exports header details with the author style and keeps musical directions in the body', () => {
    const rows = exportRows({ title: 'Canción', artist: 'Autor', keyLabel: 'Tono G', lines: parseChordPro('{time: 4/4}\n{tempo: 155}\n{year: 1989}\n{comment: Introducción}\n[G]Cantar').lines }, 90);
    expect(rows.filter((row) => row.kind === 'meta').map((row) => row.text)).toEqual(['Autor', 'Tono G', 'Compás 4/4 · Tempo 155 · Año 1989', '']);
    expect(rows.filter((row) => row.kind === 'section').map((row) => row.text)).toEqual(['Introducción']);
  });
});
