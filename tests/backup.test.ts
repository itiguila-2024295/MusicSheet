import { describe, expect, it } from 'vitest';
import { backupSchema } from '../src/data/validation/backup-schema';

const song = { id: 's', title: 'Luz', artist: '', chordPro: '[G]Luz', originalKey: { tonic: 'G', mode: 'major' },
  isFavorite: false, createdAt: 0, updatedAt: 0, lastOpenedAt: null };
const list = { id: 'l', name: 'Viernes', createdAt: 0, updatedAt: 0 };
const item = { id: 'i', setlistId: 'l', songId: 's', position: 0, soundingKey: null, capoOffset: 0 };
const backup = { version: 1, exportedAt: 0, songs: [song], setlists: [list], items: [item] };

describe('portable backup validation', () => {
  it('round-trips songs, setlists and nullable per-item keys', () => {
    expect(backupSchema.parse(JSON.parse(JSON.stringify(backup)) as unknown)).toEqual(backup);
  });
  it('rejects unsupported versions, duplicates, dangling references and invalid capo', () => {
    for (const value of [
      { ...backup, version: 2 }, { ...backup, songs: [song, song] }, { ...backup, items: [item, { ...item, id: 'other' }] },
      { ...backup, items: [{ ...item, songId: 'missing' }] }, { ...backup, items: [{ ...item, capoOffset: 12 }] },
    ]) expect(backupSchema.safeParse(value).success).toBe(false);
  });
});
