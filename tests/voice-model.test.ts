import { beforeEach, expect, it, vi } from 'vitest';
import { hasVoiceModel, installVoiceModel } from '../src/data/voice/model';
const files = vi.hoisted(() => new Map<string, number>());
vi.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(...paths: string[]) { this.uri = paths.join('/'); }
    get exists() { return files.has(this.uri.replace('/data/data/', '/data/user/0/')); }
    get size() { return files.get(this.uri.replace('/data/data/', '/data/user/0/')) ?? 0; }
    async delete() { files.delete(this.uri.replace('/data/data/', '/data/user/0/')); }
    async move(target: File) {
      files.set(target.uri, this.size); await this.delete();
      this.uri = target.uri.replace('/data/user/0/', '/data/data/');
    }
    open() { return { readBytes: async () => new Uint8Array([0x6c, 0x6d, 0x67, 0x67]), close() {} }; }
  }
  return { File, Paths: { document: 'file:///data/user/0/app/files', cache: 'file:///data/user/0/app/cache' } };
});
vi.mock('expo-file-system/legacy', () => ({ createDownloadResumable: (_url: string, uri: string) => ({
  downloadAsync: async () => { files.set(uri, 77691713); return { status: 200 }; },
  cancelAsync: async () => {},
}) }));
beforeEach(() => files.clear());
it('keeps the installed model when Android normalizes its URI after moving', async () => {
  await installVoiceModel(() => {}, new AbortController().signal);
  expect(hasVoiceModel()).toBe(true);
  expect(files.size).toBe(1);
  expect([...files.keys()][0]).toContain('/files/whisper-tiny-multilingual.bin');
});
it('does not install when canceled before downloading', async () => {
  const controller = new AbortController(); controller.abort();
  await expect(installVoiceModel(() => {}, controller.signal)).rejects.toThrow();
  expect(hasVoiceModel()).toBe(false);
});
