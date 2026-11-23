import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Cancionero',
  slug: 'cancionero',
  version: '0.1.0',
  scheme: 'cancionero',
  userInterfaceStyle: 'automatic',
  plugins: ['expo-secure-store', ['expo-camera', { cameraPermission: 'Permite fotografiar hojas de canciones.', recordAudioAndroid: false }], ['expo-image-picker', { photosPermission: 'Permite seleccionar hojas de canciones.', microphonePermission: false }], 'expo-router', 'expo-font', 'expo-status-bar', 'expo-splash-screen', 'expo-screen-orientation', 'expo-sharing', './plugins/with-short-cmake-paths', ['expo-sqlite', { enableFTS: true }]],
  experiments: { typedRoutes: true },
  ios: { supportsTablet: true, requireFullScreen: true },
  android: { package: 'com.cancionero.app' },
};
export default config;
