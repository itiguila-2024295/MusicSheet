import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Cancionero',
  slug: 'cancionero',
  version: '0.4.4',
  scheme: 'cancionero',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#0A0A0A',
  plugins: ['expo-build-properties', ['react-native-share', { enableBase64ShareAndroid: false }], ['expo-audio', { microphonePermission: 'Permite escuchar las letras del setlist sin conexión.', enableBackgroundRecording: false, enableBackgroundPlayback: false }], 'expo-secure-store', ['expo-camera', { cameraPermission: 'Permite fotografiar hojas de canciones.', recordAudioAndroid: false }], ['expo-image-picker', { photosPermission: 'Permite seleccionar hojas de canciones.', microphonePermission: 'Permite escuchar las letras del setlist sin conexión.' }], 'expo-router', 'expo-font', 'expo-status-bar', ['expo-splash-screen', { backgroundColor: '#0A0A0A', dark: { backgroundColor: '#0A0A0A' } }], 'expo-screen-orientation', 'expo-sharing', './plugins/with-short-cmake-paths', ['expo-sqlite', { enableFTS: true }]],
  experiments: { typedRoutes: true },
  ios: { supportsTablet: true, requireFullScreen: true, infoPlist: { NSMicrophoneUsageDescription: 'Permite escuchar las letras del setlist sin conexión para cambiar de canción.' } },
  android: { package: 'com.cancionero.app', versionCode: 11, permissions: ['android.permission.RECORD_AUDIO'] },
};
export default config;
