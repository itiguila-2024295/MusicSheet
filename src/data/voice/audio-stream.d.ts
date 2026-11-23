export interface AudioStreamBridge {
    init(options: { sampleRate: number; channels: number; bitsPerSample: number; audioSource: number; bufferSize: number; wavFile: string }): Promise<void> | void;
    on(event: 'data', callback: (data: string) => void): { remove(): void };
    start(): void;
    stop(): Promise<void> | void;
}
