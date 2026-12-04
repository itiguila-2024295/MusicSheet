import { useEffect, useState, type PropsWithChildren } from 'react';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useAppStore } from '@/state/app-store';
import { ScreenState } from '@/shared/components/ScreenState';
import { loadPreferences, savePreferences } from '../repositories/sqlite-preferences-repository';
import { database } from './client';
import { initializeSamples } from './initialize';
import migrations from './migrations/migrations';
import { cleanupRetiredModel } from './cleanup-retired-model';
import { cleanupUnusedScoreFiles } from '../repositories/score-repository';

export function DatabaseProvider({ children, onInitializationChange }: PropsWithChildren<{ onInitializationChange?: (state: 'loading' | 'ready' | 'error') => void }>) {
  const { success, error } = useMigrations(database, migrations);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!ready) return;
    const task = requestIdleCallback(cleanupRetiredModel);
    return () => cancelIdleCallback(task);
  }, [ready]);
  useEffect(() => { onInitializationChange?.(error || failed ? 'error' : ready ? 'ready' : 'loading'); }, [ready, error, failed, onInitializationChange]);
  useEffect(() => {
    if (!success) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void (async () => {
      await initializeSamples();
      // Cleanup is best effort; file-system cleanup must not block the library.
      await cleanupUnusedScoreFiles().catch(() => undefined);
      const preferences = await loadPreferences();
      if (!active) return;
      if (preferences) useAppStore.setState(preferences);
      let writes: Promise<void> = Promise.resolve();
      unsubscribe = useAppStore.subscribe((state, previous) => {
        if (state.theme === previous.theme && state.notation === previous.notation && state.viewerZoom === previous.viewerZoom && state.stageZoom === previous.stageZoom && state.showBeats === previous.showBeats && state.stageControlsVisible === previous.stageControlsVisible && state.stageDockVisible === previous.stageDockVisible) return;
        writes = writes.then(() => savePreferences({ theme: state.theme, notation: state.notation, viewerZoom: state.viewerZoom, stageZoom: state.stageZoom, showBeats: state.showBeats, stageControlsVisible: state.stageControlsVisible, stageDockVisible: state.stageDockVisible }))
          .catch(() => { if (active) setFailed(true); });
      });
      setReady(true);
    })().catch(() => { if (active) setFailed(true); });
    return () => { active = false; unsubscribe?.(); };
  }, [success, attempt]);

  if (error) return <ScreenState message="No se pudo preparar la biblioteca. Cierra y vuelve a abrir la aplicación." />;
  if (failed) return <ScreenState message="No se pudieron leer o guardar los datos locales." onRetry={() => { setFailed(false); setReady(false); setAttempt((value) => value + 1); }} />;
  if (!ready) return <ScreenState loading message="Preparando tu repertorio…" />;
  return children;
}
