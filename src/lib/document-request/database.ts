/**
 * 資料請求 DB アダプタ（本番 Pages Functions 用）。
 *
 * このモジュールは Pages Functions のバンドル対象（functions/ → src/lib）なので、
 * Node 組み込みモジュール（node:fs / node:sqlite / node:url）を静的 import しては
 * ならない。Workers runtime（nodejs_compat なし）はそれらの解決に失敗し、起動が
 * 壊れる（PR #188 の配備失敗と同じ症状）。node:sqlite を使うテスト用アダプタは
 * tests/helpers/documentRequestSqlite.ts に隔離し、ここは D1 binding を包む
 * ランタイムパスだけを置く。
 *
 * 受付行の保存・同じ申込の重複確認・90 日を過ぎた行の削除を扱う。通知の控え
 * （document_notice）の読み書きは notice.ts にある。
 */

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

/** プライバシーポリシーに書いた保存期間（受付から 90 日）。 */
export const RETENTION_DAYS = 90;

/**
 * 保存期間を過ぎた受付と控えを消す。受付のたびに呼び、受付が無い日は送り役の毎朝の処理が消す。
 * 失敗しても受付は止めない。
 */
export async function purgeExpired(d1: D1DatabaseLike, nowSeconds: number): Promise<void> {
  const cutoff = nowSeconds - RETENTION_DAYS * 24 * 60 * 60;
  for (const sql of [
    "DELETE FROM document_request_intake WHERE created_at < datetime(?, 'unixepoch')",
    'DELETE FROM document_notice WHERE created_at < ?',
    'DELETE FROM document_applicant_mail WHERE created_at < ?',
  ]) {
    try {
      await d1.prepare(sql).bind(cutoff).run();
    } catch (error) {
      // migration 0002・0004 の適用前は控えの表が無い。消すものも無い。
      if (!/no such table/i.test(String(error))) console.error('document-request:purge_failed');
    }
  }
}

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
  });
}

function createExecutor(exec: {
  run(sql: string, params: unknown[]): Promise<number>;
  first<T>(sql: string, params: unknown[]): Promise<T | null>;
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
  };
}

function isUniqueConstraint(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /UNIQUE constraint failed|SQLITE_CONSTRAINT_UNIQUE|duplicate key/i.test(msg);
}
