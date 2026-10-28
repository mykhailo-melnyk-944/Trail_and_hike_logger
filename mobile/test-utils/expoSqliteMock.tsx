// Test-only replacement for expo-sqlite (registered in jest.setup.ts). The provider gives screens
// a fresh in-memory database, so screen tests run against real SQL like the repository tests do.
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import type { Db } from '@/shared/db/database';

import { createTestDb, type TestDb } from './testDb';

const DbContext = createContext<TestDb | null>(null);

type Seed = (db: Db) => Promise<void>;
let seed: Seed | null = null;

// Lets a screen test put data into the database the provider creates, after migrations run.
export function setMockDbSeed(nextSeed: Seed | null): void {
  seed = nextSeed;
}

type Props = {
  children: ReactNode;
  onInit?: (db: Db) => Promise<void>;
};

export function SQLiteProvider({ children, onInit }: Props) {
  const [db, setDb] = useState<TestDb | null>(null);

  useEffect(() => {
    const testDb = createTestDb();
    let cancelled = false;
    async function init() {
      await onInit?.(testDb);
      await seed?.(testDb);
      if (!cancelled) setDb(testDb);
    }
    void init();
    return () => {
      cancelled = true;
      testDb.close();
    };
  }, [onInit]);

  return db ? <DbContext.Provider value={db}>{children}</DbContext.Provider> : null;
}

export function useSQLiteContext(): TestDb {
  const db = useContext(DbContext);
  if (!db) throw new Error('useSQLiteContext must be used within a <SQLiteProvider>');
  return db;
}
