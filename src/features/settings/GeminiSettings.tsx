import { AppAlert as Alert } from '@/shared/components/app-dialog-store';
import { useCallback, useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { readScannerKey, saveScannerKey } from '@/data/scanner/gemini';
import { ActionButton } from '@/shared/components/ActionButton';
import { useTheme } from '@/theme/use-theme';
export function GeminiSettings() {
  const [key, setKey] = useState(''); const [configured, setConfigured] = useState(false); const [busy, setBusy] = useState(false);
  const lock = useRef(false); const theme = useTheme();
  useFocusEffect(useCallback(() => { let active = true; void readScannerKey().then((value) => { if (active) setConfigured(!!value); }).catch(() => { if (active) Alert.alert('Gemini', 'No se pudo leer la configuración segura.'); }); return () => { active = false; }; }, []));
  const save = async (value: string) => {
    if (lock.current) return; lock.current = true; setBusy(true);
    try { await saveScannerKey(value); setConfigured(!!value.trim()); setKey(''); }
    catch { Alert.alert('Gemini', 'No se pudo guardar la configuración.'); }
    finally { lock.current = false; setBusy(false); }
  };
  return <View className="mt-8 gap-3">
    <Text className="font-figtree-semibold text-[15px] text-ink">Escáner e inteligencia artificial</Text>
    <Text className="font-figtree text-[13px] text-mute">{configured ? 'Clave de Gemini configurada' : 'Sin clave de Gemini'}. El procesamiento de fotos necesita internet.</Text>
    <TextInput accessibilityLabel="Clave de Gemini" placeholder={configured ? 'Nueva clave de Gemini' : 'Clave de Gemini'} placeholderTextColor={theme.mute} secureTextEntry autoCapitalize="none" autoCorrect={false} value={key} onChangeText={setKey} editable={!busy} className="rounded-xl border border-line bg-surf p-3 font-figtree text-ink" />
    <ActionButton label={configured ? 'Cambiar clave' : 'Guardar clave'} disabled={busy || !key.trim()} onPress={() => { void save(key); }} />
    {configured && <ActionButton label="Eliminar clave" secondary disabled={busy} onPress={() => Alert.alert('Eliminar clave', 'Tendrás que configurar otra clave para procesar fotos.', [{ text: 'Cancelar' }, { text: 'Eliminar', style: 'destructive', onPress: () => { void save(''); } }])} />}
  </View>;
}
