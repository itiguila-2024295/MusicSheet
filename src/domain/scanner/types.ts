import type { SongDraft } from '../songs/types';

export interface BatchScanItem {
  id: string;
  uri: string;
  width: number;
  height: number;
  status: 'pending' | 'processing' | 'review' | 'saved' | 'discarded' | 'error';
  draft?: SongDraft | undefined;
  error?: string | undefined;
  warnings?: readonly string[] | undefined;
}
