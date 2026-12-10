import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';

export const sqlite = openDatabaseSync('cancionero.db');
sqlite.execSync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
export const database = drizzle(sqlite, { schema });
