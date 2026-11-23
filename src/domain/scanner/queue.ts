export const MAX_BATCH_IMAGES = 5;
export async function processBatch<T>(items: readonly T[], process: (item: T) => Promise<void>): Promise<void> {
  if (items.length > MAX_BATCH_IMAGES) throw new Error('Batch limit exceeded');
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(2, items.length) }, async () => {
    while (cursor < items.length) { const item = items[cursor++]!; await process(item); }
  }));
}
