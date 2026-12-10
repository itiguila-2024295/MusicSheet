export interface TextMetrics { readonly width: number; readonly height: number }

/** Share native measurements across lines and visits without retaining song data indefinitely. */
export function createTextMetricsCache(maxEntries = 512, maxKeyUnits = 64_000) {
  const entries = new Map<string, TextMetrics>();
  let keyUnits = 0;
  return {
    get(key: string): TextMetrics | undefined {
      const value = entries.get(key);
      if (value) { entries.delete(key); entries.set(key, value); }
      return value;
    },
    set(key: string, value: TextMetrics): void {
      if (key.length > maxKeyUnits || !Number.isFinite(value.width) || !Number.isFinite(value.height) || value.width < 0 || value.height <= 0) return;
      if (entries.delete(key)) keyUnits -= key.length;
      entries.set(key, { ...value }); keyUnits += key.length;
      while (entries.size > maxEntries || keyUnits > maxKeyUnits) {
        const oldest = entries.keys().next().value;
        if (oldest === undefined) break;
        entries.delete(oldest); keyUnits -= oldest.length;
      }
    },
    get size() { return entries.size; },
  };
}

export const textMetricsCache = createTextMetricsCache();
export function textMetricsKey(context: { width: number; fontScale: number; fontSize: number; lineHeight: number; chord: boolean }, text: string) {
  return JSON.stringify([context.width, context.fontScale, context.fontSize, context.lineHeight, context.chord, text]);
}
