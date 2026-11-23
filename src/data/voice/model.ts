import { File, Paths } from 'expo-file-system';
import { createDownloadResumable } from 'expo-file-system/legacy';

export const voiceModel = () => new File(Paths.document, 'whisper-tiny-multilingual.bin');
const MODEL_BYTES = 77691713;
export function hasVoiceModel(): boolean { const file = voiceModel(); return file.exists && file.size === MODEL_BYTES; }
let downloading = false;
export async function installVoiceModel(onProgress: (progress: number) => void, signal: AbortSignal): Promise<void> {
  if (downloading) throw new Error('Download already active');
  downloading = true;
  const temporary = new File(Paths.cache, 'whisper-tiny-download.bin');
  const temporaryUri = temporary.uri;
  const task = createDownloadResumable('https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-tiny.bin', temporary.uri, {}, (event) => onProgress(event.totalBytesExpectedToWrite > 0 ? event.totalBytesWritten / event.totalBytesExpectedToWrite : 0));
  const cancel = () => { void task.cancelAsync().catch(() => undefined); };
  signal.addEventListener('abort', cancel);
  try {
    if (signal.aborted) throw new Error('Canceled');
    const result = await task.downloadAsync();
    if (signal.aborted || !result || result.status !== 200 || temporary.size !== MODEL_BYTES) throw new Error('Invalid model download');
    const handle = temporary.open();
    let magic: Uint8Array;
    try { magic = await handle.readBytes(4); } finally { handle.close(); }
    if (magic[0] !== 0x6c || magic[1] !== 0x6d || magic[2] !== 0x67 || magic[3] !== 0x67) throw new Error('Invalid GGML model');
    const target = voiceModel(); if (target.exists) await target.delete();
    await temporary.move(target);
    if (!hasVoiceModel()) throw new Error('Model installation failed');
  } finally {
    signal.removeEventListener('abort', cancel);
    // move() can normalize /data/user/0 to /data/data. Always clean the
    // original cache URI, never the moved File instance or a URI comparison.
    const leftover = new File(temporaryUri);
    if (leftover.exists) await leftover.delete();
    downloading = false;
  }
}
