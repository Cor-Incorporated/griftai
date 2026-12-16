/**
 * 資料請求 DB アダプタ（本番 Pages Functions 用）。
 *
 * このモジュールは Pages Functions のバンドル対象（functions/ → src/lib）なので、
 * Node 組み込みモジュール（node:fs / node:sqlite / node:url）を静的 import しては
 * ならない。Workers runtime（nodejs_compat なし）はそれらの解決に失敗し、起動が
 * 壊れる（PR #188 の配備失敗と同じ症状）。node:sqlite を使うテスト用アダプタは
 * tests/helpers/documentRequestSqlite.ts に隔離し、ここは D1 binding を包む
 * ランタイムパスだけを置く。
 */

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

export function wrapD1Database(d1: D1DatabaseLike): DocumentRequestDatabase {
  return createExecutor({
    async run(sql: string, params: unknown[]) {
      const result = (await d1
        .prepare(sql)
        .bind(...params)
        .run()) as RunResult;
      return result.meta?.changes ?? 0;
    },
    first<T>(sql: string, params: unknown[]) {
      return d1
        .prepare(sql)
        .bind(...params)
        .first<T>();
    },
    all<T>(sql: string, params: unknown[]) {
      return d1
        .prepare(sql)
        .bind(...params)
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
