import { create } from 'zustand';
import type { BatchScanItem } from '@/domain/scanner/types';
export const useScannerStore = create<{ items: BatchScanItem[]; update: (id: string, patch: Partial<BatchScanItem>) => void }>((set) => ({ items: [], update: (id, patch) => set((state) => ({ items: state.items.map((item) => item.id === id ? { ...item, ...patch } : item) })) }));
