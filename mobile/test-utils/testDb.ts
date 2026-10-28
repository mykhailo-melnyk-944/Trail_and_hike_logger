/// <reference types="node" />
// Test-only: expo-sqlite is a native module and can't run in Jest, so tests use the SQLite
// built into Node (node:sqlite) behind the same Db interface. The SQL is real, only the driver differs.
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import type { SQLiteBindValue } from 'expo-sqlite';

import type { Db } from '@/shared/db/database';

export type TestDb = Db & { close(): void };

function toNodeParams(params: SQLiteBindValue[]): SQLInputValue[] {
  return params.map((value) => {
    if (typeof value === 'boolean') return value ? 1 : 0;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    return value;
  });
}

export function createTestDb(): TestDb {
  const sqlite = new DatabaseSync(':memory:');

  return {
    async execAsync(source) {
      sqlite.exec(source);
    },
    async runAsync(source, params) {
      return sqlite.prepare(source).run(...toNodeParams(params));
    },
    async getFirstAsync<T>(source: string, params: SQLiteBindValue[]) {
      const row = sqlite.prepare(source).get(...toNodeParams(params));
      return (row as T | undefined) ?? null;
    },
    async getAllAsync<T>(source: string, params: SQLiteBindValue[]) {
      return sqlite.prepare(source).all(...toNodeParams(params)) as T[];
    },
    async withTransactionAsync(task) {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      sqlite.close();
    },
  };
}
