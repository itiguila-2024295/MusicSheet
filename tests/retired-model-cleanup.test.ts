import { beforeEach, expect, it, vi } from 'vitest';
import { cleanupRetiredModel } from '../src/data/database/cleanup-retired-model';

const files = vi.hoisted(() => new Set<string>());
vi.mock('expo-file-system', () => ({
  Paths: { document: 'documents', cache: 'cache' },
  File: class {
    path: string;
    constructor(directory: string, name: string) { this.path = `${directory}/${name}`; }
    get exists() { return files.has(this.path); }
    delete() { files.delete(this.path); }
  },
}));
beforeEach(() => files.clear());
it('removes only retired model files and preserves the repertoire and other files', () => {
  ['documents/whisper-tiny-multilingual.bin', 'cache/whisper-tiny-download.bin', 'documents/cancionero.db', 'documents/my-song.json', 'cache/photo.jpg'].forEach((file) => files.add(file));
  cleanupRetiredModel();
  cleanupRetiredModel();
  expect([...files]).toEqual(['documents/cancionero.db', 'documents/my-song.json', 'cache/photo.jpg']);
});
