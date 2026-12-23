/**
 * 資料請求 DB のテスト専用アダプタ（node:sqlite / node:fs 依存）。
 *
 * vitest は Node 上で動くので Node 組み込みを自由に使える一方、
 * このモジュールを functions/ や src/ から import すると Pages Functions の
 * バンドルに Node 依存が入り込み、Workers runtime（nodejs_compat なし）の
 * 起動が壊れる。そのため tests/ 配下に隔離しており、本番コードからは
 * import 禁止（src/lib/document-request/database.ts の先頭コメント参照）。
 *
 * db は本番と同じ wrapD1Database 経由で作る（メモリ SQLite を D1 binding と
 * 同じ API 形状で包み、本番アダプタのパスをそのまま検証する）。
 */
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type {
  D1DatabaseLike,
  DocumentRequestDatabase,
} from '../../src/lib/document-request/database';
import { wrapD1Database } from '../../src/lib/document-request/database';
import { setDocumentRequestTestDatabase } from '../../src/lib/document-request/intake';

const MIGRATIONS_DIR = new URL('../../migrations/document-request/', import.meta.url);

/** 本番と同じ順で当てる。upTo は「そこまでしか適用していない」本番を試すため。 */
export function applyMigrationsSqlite(db: DatabaseSync, upTo = '9999'): void {
  for (const name of readdirSync(MIGRATIONS_DIR).sort()) {
    if (name.slice(0, 4) <= upTo) {
      db.exec(readFileSync(fileURLToPath(new URL(name, MIGRATIONS_DIR)), 'utf8'));
    }
  }
}

/** node:sqlite を Pages の D1 binding と同じ API 形状で包む。 */
function sqliteBinding(sqlite: DatabaseSync): D1DatabaseLike {
  return {
    prepare(sql: string) {
      return {
        bind(...params: unknown[]) {
          const bound = params as SQLInputValue[];
          return {
            async run(): Promise<{ success?: boolean; meta?: { changes?: number } }> {
              const result = sqlite.prepare(sql).run(...bound);
              return { success: true, meta: { changes: Number(result.changes) } };
            },
            async first<T>(): Promise<T | null> {
              const row = sqlite.prepare(sql).get(...bound) as T | undefined;
              return row ?? null;
            },
            async all<T>(): Promise<{ results?: T[] }> {
              return { results: sqlite.prepare(sql).all(...bound) as T[] };
            },
          };
        },
      };
    },
  };
}

export function createMemoryD1Binding(upTo?: string): {
  binding: D1DatabaseLike;
  db: DocumentRequestDatabase;
  sqlite: DatabaseSync;
} {
  const sqlite = new DatabaseSync(':memory:');
  applyMigrationsSqlite(sqlite, upTo);
  const binding = sqliteBinding(sqlite);
  return { binding, db: wrapD1Database(binding), sqlite };
}

export function createMemoryDocumentRequestDatabase(): DocumentRequestDatabase {
  return createMemoryD1Binding().db;
}

export function createFileDocumentRequestDatabase(filePath: string): {
  db: DocumentRequestDatabase;
  close: () => void;
} {
  const sqlite = new DatabaseSync(filePath);
  // 開き直したときは適用済み（列の追加は 2 回当てられない）
  const applied = sqlite
    .prepare("SELECT 1 FROM sqlite_master WHERE name = 'document_request_intake'")
    .get();
  if (!applied) applyMigrationsSqlite(sqlite);
  const binding = sqliteBinding(sqlite);
  return { db: wrapD1Database(binding), close: () => sqlite.close() };
}

/** intake の deps.db 省略時の既定 DB を新規メモリ DB に差し替える（旧 intake.ts の同名関数と同じ役割）。 */
export function resetDocumentRequestIntakeForTests(): void {
  setDocumentRequestTestDatabase(createMemoryDocumentRequestDatabase());
}
