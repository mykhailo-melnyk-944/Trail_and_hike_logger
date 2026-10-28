import type { SQLiteBindValue } from 'expo-sqlite';

import { migrations } from './migrations';

export const DATABASE_NAME = 'stopa.db';

// The subset of expo-sqlite's SQLiteDatabase the app uses. Repositories depend on this type
// instead of the native class, so tests can pass an in-memory database running in Node.
export type Db = {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, params: SQLiteBindValue[]): Promise<unknown>;
  getFirstAsync<T>(source: string, params: SQLiteBindValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, params: SQLiteBindValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
};

// Called once when the app opens the database (SQLiteProvider's onInit).
export async function initDatabase(db: Db): Promise<void> {
  // SQLite has foreign keys off by default and the setting is per connection,
  // so ON DELETE CASCADE only works after this runs on every app start.
  await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  await migrate(db);
}

// The database remembers how many migrations it has run in PRAGMA user_version,
// so on each start only the new ones run, each in its own transaction.
export async function migrate(db: Db): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const currentVersion = row?.user_version ?? 0;

  for (let version = currentVersion; version < migrations.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migrations[version]);
      // PRAGMA doesn't accept bound parameters; version is a number we control.
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
