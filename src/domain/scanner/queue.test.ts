import { describe, expect, it } from 'vitest';
import { processBatch } from './queue';
describe('batch processing', () => {
  it('rejects oversized batches before invoking the processor', async () => {
    let called = false;
    await expect(processBatch([1, 2, 3, 4, 5, 6], async () => { called = true; })).rejects.toThrow();
    expect(called).toBe(false);
  });
  it('runs at most two jobs and processes each image once', async () => {
    let active = 0; let maximum = 0; const seen: number[] = [];
    await processBatch([1, 2, 3, 4, 5], async (item) => {
      active++; maximum = Math.max(maximum, active);
      await new Promise<void>((resolve) => setTimeout(resolve, 1));
      seen.push(item); active--;
    });
    expect(maximum).toBe(2); expect(seen.sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
