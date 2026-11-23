import { useEffect, useState } from 'react';
import { useKeepAwake } from 'expo-keep-awake';
import * as Orientation from 'expo-screen-orientation';
import * as SystemUI from 'expo-system-ui';
import { useTheme } from '@/theme/use-theme';

let orientationOperations: Promise<void> = Promise.resolve();

export function useStageLifecycle() {
  useKeepAwake('cancionero-stage');
  const theme = useTheme();
  const [orientationFailed, setOrientationFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let previous: Orientation.OrientationLock | null = null;
    const operation = orientationOperations.then(async () => {
      previous = await Orientation.getOrientationLockAsync();
      const current = await Orientation.getOrientationAsync();
      if (!active) return;
      await Orientation.lockAsync(current === Orientation.Orientation.LANDSCAPE_LEFT || current === Orientation.Orientation.LANDSCAPE_RIGHT ? Orientation.OrientationLock.LANDSCAPE : Orientation.OrientationLock.PORTRAIT_UP);
    }).catch(() => { if (active) setOrientationFailed(true); });
    orientationOperations = operation;
    return () => {
      active = false;
      orientationOperations = operation.then(async () => { if (previous !== null) await Orientation.lockAsync(previous); }).catch(() => undefined);
      void SystemUI.setBackgroundColorAsync(theme.bg).catch(() => undefined);
    };
  }, [theme.bg]);
  return { orientationFailed };
}
