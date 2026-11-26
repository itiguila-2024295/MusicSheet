import type { Song, SongDraft } from './types';
export function songIdentity(song: Pick<SongDraft, 'title' | 'artist'>): string {
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return `${normalize(song.title)}\n${normalize(song.artist)}`;
}
export function sameSongContent(left: SongDraft, right: SongDraft): boolean {
  return left.title === right.title && left.artist === right.artist && left.originalKey.tonic === right.originalKey.tonic && left.originalKey.mode === right.originalKey.mode && left.chordPro.replace(/\r\n?/g, '\n') === right.chordPro.replace(/\r\n?/g, '\n');
}
export interface SongImportRow { draft: SongDraft; matches: readonly Song[]; repeatedInFile: boolean }
export type SongImportChoice = { action: 'keep' | 'add' } | { action: 'replace'; targetId: string };
export function buildSongImportPlan(incoming: readonly SongDraft[], existing: readonly Song[]): SongImportRow[] {
  const seen = new Set<string>();
  const byIdentity = new Map<string, Song[]>();
  existing.forEach((song) => { const identity = songIdentity(song); const group = byIdentity.get(identity) ?? []; group.push(song); byIdentity.set(identity, group); });
  return incoming.map((draft) => {
    const identity = songIdentity(draft); const repeatedInFile = seen.has(identity); seen.add(identity);
    return { draft, repeatedInFile, matches: byIdentity.get(identity) ?? [] };
  });
}
