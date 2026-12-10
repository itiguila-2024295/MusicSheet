import * as SecureStore from 'expo-secure-store';
import { File } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { requestScan } from './gemini-api';

const credential = 'cancionero.gemini-key';
export const readScannerKey = () => SecureStore.getItemAsync(credential);
export const saveScannerKey = (key: string) => key.trim() ? SecureStore.setItemAsync(credential, key.trim()) : SecureStore.deleteItemAsync(credential);
export async function scanImage(uri: string, width: number, height: number, key: string, signal: AbortSignal) {
  const image = await manipulateAsync(uri, Math.max(width, height) > 2600 ? [{ resize: width >= height ? { width: 2600 } : { height: 2600 } }] : [], { compress: 0.92, format: SaveFormat.JPEG });
  const file = new File(image.uri);
  try {
    if (signal.aborted) throw new Error('Canceled');
    if (file.size > 8 * 1024 * 1024) throw new Error('Image too large');
    const data = await file.base64();
    return await requestScan(data, key, signal);
  } finally { if (file.exists) file.delete(); }
}
