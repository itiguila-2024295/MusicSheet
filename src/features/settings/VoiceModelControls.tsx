import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { hasVoiceModel, installVoiceModel } from '@/data/voice/model';
import { ActionButton } from '@/shared/components/ActionButton';

export function VoiceModelControls() {
  const [ready, setReady] = useState(hasVoiceModel);
  const [progress, setProgress] = useState<number | null>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const install = async () => {
    if (controller.current) return;
    const abort = new AbortController(); controller.current = abort; setProgress(0);
    try { await installVoiceModel((value) => { if (!abort.signal.aborted) setProgress(value); }, abort.signal); if (!abort.signal.aborted) setReady(true); }
    catch { if (!abort.signal.aborted) Alert.alert('No se pudo descargar', 'Revisa la conexión y el espacio disponible e inténtalo de nuevo.'); }
    finally { controller.current = null; if (!abort.signal.aborted) setProgress(null); }
  };
  return <View className="mt-8 gap-3">
    <Text className="font-figtree-semibold text-[15px] text-ink">Escucha sin conexión</Text>
    <Text className="font-figtree text-[13px] text-mute">{ready ? 'Modelo de español instalado. La escucha se activa desde el modo escenario.' : 'Descarga Whisper Tiny multilingüe (aprox. 75 MB) una vez. Después el audio se procesa en este dispositivo, sin enviarlo a internet.'}</Text>
    <ActionButton label={progress === null ? ready ? 'Reinstalar modelo de voz' : 'Descargar modelo de voz' : `Descargando… ${Math.round(progress * 100)} %`} disabled={progress !== null} onPress={() => { void install(); }} />
    {progress !== null && <ActionButton label="Cancelar descarga" secondary onPress={() => { controller.current?.abort(); setProgress(null); }} />}
  </View>;
}
