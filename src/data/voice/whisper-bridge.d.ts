// Narrow contract for the installed whisper.rn 0.7.4 public API. Its package
// export map otherwise resolves TypeScript source that is incompatible with
// exactOptionalPropertyTypes. Runtime resolution remains the native index.
export interface Transcription {
    stop(): Promise<void>;
    promise: Promise<{ result: string; isAborted: boolean }>;
}
export interface WhisperBridge {
  initWhisper(options: { filePath: string; useGpu: boolean; useCoreMLIos: boolean }): Promise<{
    transcribeData(data: ArrayBuffer, options: { language: string; translate: boolean; maxThreads: number }): Transcription;
    release(): Promise<void>;
  }>;
}
