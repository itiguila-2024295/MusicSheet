import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'ChartBook',
  slug: 'cancionero',
  icon: './assets/branding/app-icon.png',
  version: '0.4.10',
  scheme: ['cancionero', 'chartbook'],
  userInterfaceStyle: 'automatic',
  backgroundColor: '#0A0A0A',
  plugins: ['@config-plugins/react-native-pdf', '@config-plugins/react-native-blob-util', 'expo-build-properties', ['react-native-share', { enableBase64ShareAndroid: false }], 'expo-secure-store', ['expo-camera', { cameraPermission: 'Permite fotografiar hojas de canciones.', recordAudioAndroid: false, microphonePermission: false }], ['expo-image-picker', { photosPermission: 'Permite seleccionar hojas de canciones.', microphonePermission: false }], 'expo-router', 'expo-font', 'expo-status-bar', ['expo-splash-screen', { image: './assets/branding/splash-logo.png', imageWidth: 132, backgroundColor: '#0A0A0A', dark: { image: './assets/branding/splash-logo.png', backgroundColor: '#0A0A0A' } }], 'expo-screen-orientation', 'expo-sharing', './plugins/with-short-cmake-paths', ['expo-sqlite', { enableFTS: true }]],
  experiments: { typedRoutes: true },
  ios: { supportsTablet: true, requireFullScreen: true },
  android: { package: 'com.cancionero.app', versionCode: 17, softwareKeyboardLayoutMode: 'resize', blockedPermissions: ['android.permission.RECORD_AUDIO', 'android.permission.MODIFY_AUDIO_SETTINGS'], adaptiveIcon: { foregroundImage: './assets/branding/adaptive-foreground.png', backgroundColor: '#7A3F1C', monochromeImage: './assets/branding/adaptive-monochrome.png' } },
};
export default config;
