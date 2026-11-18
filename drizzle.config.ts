import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/data/database/schema/index.ts',
  out: './src/data/database/migrations',
  dialect: 'sqlite',
  driver: 'expo',
});
