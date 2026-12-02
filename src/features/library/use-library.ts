import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { songRepository } from '@/data/repositories/sqlite-song-repository';
import type { LibraryFilter, LibraryOptions, Song } from '@/domain/songs/types';
import { useAppStore } from '@/state/app-store';

export function useLibrary(text: string, filter: LibraryFilter, options?: LibraryOptions) {
  const [songs, setSongs] = useState<readonly Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const request = useMemo(() => ({ text, filter, ...options, attempt }), [text, filter, options, attempt]);
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    useAppStore.getState().setTabBarCollapsed(false);
    const timer = setTimeout(() => {
      void songRepository.list(request).then((result) => {
        if (active) { setSongs(result); setLoading(false); }
      }).catch(() => { if (active) { setFailed(true); setLoading(false); } });
    }, request.text ? 150 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [request]));
  return { songs, loading, failed, retry: () => setAttempt((value) => value + 1) };
}
