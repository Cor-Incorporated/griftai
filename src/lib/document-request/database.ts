import { readFileSync } from 'node:fs';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const migrationSql = readFileSync(
  fileURLToPath(new URL('../../../migrations/document-request/0001_init.sql', import.meta.url)),
  'utf8'
);

export type NotificationStatus = 'queued' | 'pending' | 'ambiguous';

export type NotificationDeliveryMeta = {
  status: NotificationStatus;
  sink_contract: string;
  sink_ack_at: string | null;
  first_post_started_at: string | null;
  last_error: string | null;
};

export interface IntakeRow {
  idempotency_key: string;
  receipt_id: string;
  submission_json: string;
}

export interface DocumentRequestDatabase {
  tryInsertIntake(row: {
    idempotencyKey: string;
    receiptId: string;
    submissionJson: string;
  }): Promise<'inserted' | 'duplicate'>;
  getIntakeByKey(idempotencyKey: string): Promise<IntakeRow | null>;
  getIntakeByReceiptId(receiptId: string): Promise<IntakeRow | null>;
  insertNotificationPending(receiptId: string): Promise<void>;
  getNotificationStatus(receiptId: string): Promise<NotificationStatus | null>;
  getNotificationDeliveryMeta(receiptId: string): Promise<NotificationDeliveryMeta | null>;
  tryBeginNotificationDelivery(receiptId: string): Promise<boolean>;
  recoverStaleInflightNotifications(maxAgeSec: number): Promise<number>;
  tryStampFirstPostStarted(receiptId: string, startedAt: string): Promise<boolean>;
  markNotificationWireFailClosed(receiptId: string, lastError: string): Promise<void>;
  markNotificationQueued(receiptId: string): Promise<void>;
  markNotificationAmbiguous(
    receiptId: string,
    info: { sinkContract: string; sinkAckAt: string | null; lastError: string }
  ): Promise<void>;
  recordNotificationAttemptFailed(receiptId: string, lastError: string): Promise<void>;
  resolveNotificationAmbiguity(
    receiptId: string,
    resolution: 'never_delivered' | 'sink_confirmed'
  ): Promise<boolean>;
  listPendingReceiptIds(): Promise<string[]>;
  listAmbiguousReceiptIds(): Promise<string[]>;
}

type D1Statement = {
  bind(...values: unknown[]): {
    run(): Promise<{ success?: boolean }>;
    first<T>(): Promise<T | null>;
    all<T>(): Promise<{ results?: T[] }>;
  };
};

export type D1DatabaseLike = {
  prepare(sql: string): D1Statement;
  batch?(statements: Array<{ sql: string; args?: unknown[] }>): Promise<unknown[]>;
};

type RunResult = { meta?: { changes?: number } };

function sqlParams(params: unknown[]): SQLInputValue[] {
  return params as SQLInputValue[];
}

export function wrapD1Database(d1: D1DatabaseLike): DocumentRequestDatabase {
  return createExecutor({
    async run(sql: string, params: unknown[]) {
      const result = (await d1
        .prepare(sql)
        .bind(...sqlParams(params))
        .run()) as RunResult;
      return result.meta?.changes ?? 0;
    },
    first<T>(sql: string, params: unknown[]) {
      return d1
        .prepare(sql)
        .bind(...sqlParams(params))
        .first<T>();
    },
    all<T>(sql: string, params: unknown[]) {
      return d1
        .prepare(sql)
        .bind(...sqlParams(params))
        .all<T>()
        .then((r) => r.results ?? []);
    },
  });
}

function createExecutor(exec: {
  run(sql: string, params: unknown[]): Promise<number>;
  first<T>(sql: string, params: unknown[]): Promise<T | null>;
  all<T>(sql: string, params: unknown[]): Promise<T[]>;
}): DocumentRequestDatabase {
  return {
    async tryInsertIntake(row) {
      try {
        await exec.run(
          `INSERT INTO document_request_intake (idempotency_key, receipt_id, submission_json)
           VALUES (?, ?, ?)`,
          [row.idempotencyKey, row.receiptId, row.submissionJson]
        );
        return 'inserted';
      } catch (err) {
        if (isUniqueConstraint(err)) return 'duplicate';
        throw err;
      }
    },
    getIntakeByKey(idempotencyKey) {
      return exec.first<IntakeRow>(
        `SELECT idempotency_key, receipt_id, submission_json
         FROM document_request_intake WHERE idempotency_key = ?`,
        [idempotencyKey]
      );
    },
    getIntakeByReceiptId(receiptId) {
      return exec.first<IntakeRow>(
        `SELECT idempotency_key, receipt_id, submission_json
         FROM document_request_intake WHERE receipt_id = ?`,
        [receiptId]
      );
    },
    async insertNotificationPending(receiptId) {
      await exec.run(
        `INSERT INTO document_request_notification (receipt_id, status, attempts, last_error)
         VALUES (?, 'pending', 0, NULL)`,
        [receiptId]
      );
    },
    getNotificationStatus(receiptId) {
      return exec
        .first<{
          status: NotificationStatus;
        }>(`SELECT status FROM document_request_notification WHERE receipt_id = ?`, [receiptId])
        .then((row) => row?.status ?? null);
    },
    getNotificationDeliveryMeta(receiptId) {
      return exec.first<NotificationDeliveryMeta>(
        `SELECT status, sink_contract, sink_ack_at, first_post_started_at, last_error
         FROM document_request_notification WHERE receipt_id = ?`,
        [receiptId]
      );
    },
    async tryBeginNotificationDelivery(receiptId) {
      const changes = await exec.run(
        `UPDATE document_request_notification
         SET last_error = 'inflight', updated_at = datetime('now')
         WHERE receipt_id = ?
           AND status = 'pending'
           AND first_post_started_at IS NULL
           AND (last_error IS NULL OR last_error != 'inflight')`,
        [receiptId]
      );
      return changes > 0;
    },
    async recoverStaleInflightNotifications(maxAgeSec) {
      const modifier = maxAgeSec <= 0 ? '0 seconds' : `-${maxAgeSec} seconds`;
      return exec.run(
        `UPDATE document_request_notification
         SET last_error = NULL, updated_at = datetime('now')
         WHERE status = 'pending'
           AND first_post_started_at IS NULL
           AND last_error = 'inflight'
           AND updated_at <= datetime('now', ?)`,
        [modifier]
      );
    },
    async tryStampFirstPostStarted(receiptId, startedAt) {
      const changes = await exec.run(
        `UPDATE document_request_notification
         SET first_post_started_at = COALESCE(first_post_started_at, ?), updated_at = datetime('now')
         WHERE receipt_id = ?
           AND first_post_started_at IS NULL
           AND status IN ('pending', 'ambiguous')`,
        [startedAt, receiptId]
      );
      return changes > 0;
    },
    async markNotificationWireFailClosed(receiptId, lastError) {
      await exec.run(
        `UPDATE document_request_notification
         SET status = 'ambiguous', attempts = attempts + 1, last_error = ?,
             sink_contract = CASE WHEN sink_contract = 'v1' THEN 'v1' ELSE 'none' END,
             updated_at = datetime('now')
         WHERE receipt_id = ?
           AND status IN ('pending', 'ambiguous')`,
        [lastError, receiptId]
      );
    },
    async markNotificationQueued(receiptId) {
      await exec.run(
        `UPDATE document_request_notification
         SET status = 'queued', attempts = attempts + 1, last_error = NULL,
             sink_contract = 'none', sink_ack_at = NULL, updated_at = datetime('now')
         WHERE receipt_id = ?`,
        [receiptId]
      );
    },
    async markNotificationAmbiguous(receiptId, info) {
      await exec.run(
        `UPDATE document_request_notification
         SET status = 'ambiguous', attempts = attempts + 1, last_error = ?,
             sink_contract = CASE WHEN sink_ack_at IS NULL THEN ? ELSE sink_contract END,
             sink_ack_at = COALESCE(sink_ack_at, ?),
             updated_at = datetime('now')
         WHERE receipt_id = ?`,
        [info.lastError, info.sinkContract, info.sinkAckAt, receiptId]
      );
    },
    async recordNotificationAttemptFailed(receiptId, lastError) {
      await exec.run(
        `UPDATE document_request_notification
         SET status = 'pending', attempts = attempts + 1, last_error = ?, updated_at = datetime('now')
         WHERE receipt_id = ?
           AND first_post_started_at IS NULL`,
        [lastError, receiptId]
      );
    },
    listPendingReceiptIds() {
      return exec
        .all<{
          receipt_id: string;
        }>(
          `SELECT receipt_id FROM document_request_notification
           WHERE status = 'pending' AND first_post_started_at IS NULL
           ORDER BY updated_at`,
          []
        )
        .then((rows) => rows.map((r) => r.receipt_id));
    },
    listAmbiguousReceiptIds() {
      return exec
        .all<{
          receipt_id: string;
        }>(
          `SELECT receipt_id FROM document_request_notification WHERE status = 'ambiguous' ORDER BY updated_at`,
          []
        )
        .then((rows) => rows.map((r) => r.receipt_id));
    },
    async resolveNotificationAmbiguity(receiptId, resolution) {
      if (resolution === 'sink_confirmed') {
        return (
          (await exec.run(
            `UPDATE document_request_notification
             SET status = 'queued', last_error = NULL, updated_at = datetime('now')
             WHERE receipt_id = ? AND status = 'ambiguous'`,
            [receiptId]
          )) > 0
        );
      }
      return (
        (await exec.run(
          `UPDATE document_request_notification
           SET status = 'pending', last_error = 'operator_never_delivered', sink_contract = 'none',
               sink_ack_at = NULL, first_post_started_at = NULL, updated_at = datetime('now')
           WHERE receipt_id = ? AND status = 'ambiguous'`,
          [receiptId]
        )) > 0
      );
    },
  };
}

function isUniqueConstraint(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /UNIQUE constraint failed|SQLITE_CONSTRAINT_UNIQUE|duplicate key/i.test(msg);
}

export function applyMigrationsSqlite(db: DatabaseSync): void {
  db.exec(migrationSql);
}

export function createMemoryDocumentRequestDatabase(): DocumentRequestDatabase {
  const sqlite = new DatabaseSync(':memory:');
  applyMigrationsSqlite(sqlite);
  return wrapSqliteDatabase(sqlite);
}

/** Vitest 用: Pages の D1 binding と同じ API でメモリ DB を包む。 */
export function createMemoryD1Binding(): { binding: D1DatabaseLike; db: DocumentRequestDatabase } {
  const sqlite = new DatabaseSync(':memory:');
  applyMigrationsSqlite(sqlite);
  const db = wrapSqliteDatabase(sqlite);
  const binding: D1DatabaseLike = {
    prepare(sql: string) {
      return {
        bind(...params: SQLInputValue[]) {
          const bound = sqlParams(params);
          return {
            async run() {
              const result = sqlite.prepare(sql).run(...bound);
              return { success: true, meta: { changes: Number(result.changes) } };
            },
            async first<T>() {
              const row = sqlite.prepare(sql).get(...bound) as T | undefined;
              return row ?? null;
            },
            async all<T>() {
              return { results: sqlite.prepare(sql).all(...bound) as T[] };
            },
          };
        },
      };
    },
  };
  return { binding, db };
}

export function createFileDocumentRequestDatabase(filePath: string): {
  db: DocumentRequestDatabase;
  close: () => void;
} {
  const sqlite = new DatabaseSync(filePath);
  applyMigrationsSqlite(sqlite);
  return { db: wrapSqliteDatabase(sqlite), close: () => sqlite.close() };
}

function wrapSqliteDatabase(sqlite: DatabaseSync): DocumentRequestDatabase {
  return createExecutor({
    run(sql: string, params: unknown[]) {
      const result = sqlite.prepare(sql).run(...sqlParams(params));
      return Promise.resolve(Number(result.changes));
    },
    first<T>(sql: string, params: unknown[]) {
      const row = sqlite.prepare(sql).get(...sqlParams(params)) as T | undefined;
      return Promise.resolve(row ?? null);
    },
    all<T>(sql: string, params: unknown[]) {
      const rows = sqlite.prepare(sql).all(...sqlParams(params)) as T[];
      return Promise.resolve(rows);
    },
  });
}
