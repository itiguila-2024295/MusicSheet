import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { songRepository } from '@/data/repositories/sqlite-song-repository';
import type { Song } from '@/domain/songs/types';
import { useAppStore } from '@/state/app-store';

export function useViewerSong(id: string | undefined) {
  const [song, setSong] = useState<Song | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const request = useMemo(() => ({ id, attempt }), [id, attempt]);
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    useAppStore.getState().setTabBarCollapsed(false);
    void (async () => {
      const result = request.id ? await songRepository.get(request.id) : null;
      if (!active) return;
      if (result) {
        useAppStore.getState().openSong(result);
        // Recents metadata must not hold the readable screen behind a write.
        const openedAt = Date.now();
        requestIdleCallback(() => {
          void songRepository.markOpened(result.id, openedAt).catch(() => {
            console.warn('[CancioneroNavigation] recent-write-failed');
          });
        }, { timeout: 1000 });
      }
      setSong(result);
      setLoading(false);
    })().catch(() => { if (active) { setFailed(true); setLoading(false); } });
    return () => { active = false; useAppStore.getState().closeSong(); };
  }, [request]));
  return { song, setSong, loading, failed, retry: () => setAttempt((value) => value + 1) };
}
