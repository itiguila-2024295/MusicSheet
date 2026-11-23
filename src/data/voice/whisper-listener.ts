import { getRecordingPermissionsAsync } from 'expo-audio';
import { voiceModel, hasVoiceModel } from './model';
import type { WhisperBridge } from './whisper-bridge';
import type { AudioStreamBridge } from './audio-stream';

let lease: Promise<void> = Promise.resolve();
export async function startVoiceListener(signal: AbortSignal, onText: (text: string, capturedAt: number) => void, onFailure: () => void): Promise<() => Promise<void>> {
  const previous = lease;
  let unlock = () => {};
  lease = new Promise<void>((resolve) => { unlock = resolve; });
  await previous;
  const report = (step: string) => { if (__DEV__) console.info(`[Offline voice] ${step}`); };
  let dispose: (() => Promise<void>) | undefined;
  try {
    if (signal.aborted) { unlock(); return async () => {}; }
    if (!hasVoiceModel()) throw new Error('Primero descarga el modelo de voz en Ajustes.');
    report('checking microphone permission');
    if (!(await getRecordingPermissionsAsync()).granted) throw new Error('Activa el permiso de micrófono en los ajustes del dispositivo.');
    if (signal.aborted) { unlock(); return async () => {}; }
    // Dynamic imports keep manual Stage Mode usable if the native voice modules
    // have not yet been included in a rebuilt development application.
    // The package's export map points TS at non-strict upstream source.
    // Keep its runtime entry lazy and validate our narrow public contract locally.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const nativeWhisper: unknown = require('whisper.rn/index');
    const { initWhisper } = nativeWhisper as WhisperBridge;
    report('loading audio bridge');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const audioModule: unknown = require('@fugood/react-native-audio-pcm-stream');
    const { default: audio } = audioModule as { default: AudioStreamBridge };
    report('loading local model');
    const context = await initWhisper({ filePath: voiceModel().uri, useGpu: false, useCoreMLIos: false });
    report('local model loaded');
    let stopped = false; let busy = false;
    let task: ReturnType<typeof context.transcribeData> | undefined;
    let completion: Promise<void> = Promise.resolve();
    let samples = new Float32Array(96000); let offset = 0; let energy = 0;
    let subscription: { remove(): void } | undefined;
    let stopPromise: Promise<void> | undefined;
    dispose = () => {
      if (stopPromise) return stopPromise;
      stopped = true; subscription?.remove();
      stopPromise = (async () => {
        try { await audio.stop(); } catch { /* Stop still releases the context. */ }
        try { await task?.stop(); await completion; } finally { await context.release(); }
      })().finally(unlock);
      return stopPromise;
    };
    const stop = dispose;
    signal.addEventListener('abort', () => { void stop().catch(() => undefined); }, { once: true });
    if (signal.aborted) { await stop(); return stop; }
    try {
      await audio.init({ sampleRate: 16000, channels: 1, bitsPerSample: 16, audioSource: 6, bufferSize: 4096, wavFile: '' });
      if (signal.aborted) { await stop(); return stop; }
      subscription = audio.on('data', (base64) => {
        if (stopped || signal.aborted) return;
        const bytes = atob(base64);
        for (let index = 0; index + 1 < bytes.length; index += 2) {
          let value = bytes.charCodeAt(index) | bytes.charCodeAt(index + 1) << 8;
          if (value >= 32768) value -= 65536;
          const sample = value / 32768;
          samples[offset++] = sample; energy += sample * sample;
          if (offset !== samples.length) continue;
          const window = samples; const rms = Math.sqrt(energy / samples.length);
          samples = new Float32Array(96000); offset = 0; energy = 0;
          // No growing audio queue: drop a window when inference is behind.
          if (busy || rms < 0.008) continue;
          busy = true; const capturedAt = performance.now() - 6000;
          try { task = context.transcribeData(window.buffer, { language: 'es', translate: false, maxThreads: 2 }); }
          catch { onFailure(); void stop().catch(() => undefined); return; }
          completion = task.promise.then((result) => { if (!stopped && !signal.aborted && !result.isAborted) onText(result.result, capturedAt); })
            .catch(() => { if (!stopped && !signal.aborted) { onFailure(); void stop().catch(() => undefined); } })
            .finally(() => { busy = false; task = undefined; });
        }
      });
      audio.start();
      return stop;
    } catch (error) { await stop(); throw error; }
  } catch (error) { if (!dispose) unlock(); throw error; }
}
