const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/**', '.expo/**', 'outputs/**', 'android/**', 'ios/**', '.cxx/**',
    'modules/**/android/build/**', 'modules/**/android/.gradle/**', 'modules/**/ios/build/**',
    'src/data/database/migrations/**'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: { '@typescript-eslint/no-explicit-any': 'error' },
  },
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: ['react', 'react/*', 'react-native', 'react-native/*', 'expo', 'expo-*', 'drizzle-orm', 'drizzle-orm/*', '@/data/*', '@/features/*', '@/theme/*', '@/state/*', '../../data/*', '../../features/*'],
      }],
    },
  },
]);
