import { wrapD1Database, type D1DatabaseLike, type DocumentRequestDatabase } from './database';

export type InternalScheduleDatabase = DocumentRequestDatabase & {
  recoverStaleInflightForReceipt(receiptId: string, maxAgeSec: number): Promise<number>;
};

export function wrapInternalScheduleDatabase(d1: D1DatabaseLike): InternalScheduleDatabase {
  const base = wrapD1Database(d1);
  return {
    ...base,
    async recoverStaleInflightForReceipt(receiptId: string, maxAgeSec: number) {
      const modifier = maxAgeSec <= 0 ? '0 seconds' : `-${maxAgeSec} seconds`;
      const stmt = d1.prepare(
        `UPDATE document_request_notification
         SET last_error = NULL, updated_at = datetime('now')
         WHERE receipt_id = ?
           AND status = 'pending'
           AND first_post_started_at IS NULL
           AND last_error = 'inflight'
           AND updated_at <= datetime('now', ?)`
      );
      const result = (await stmt.bind(receiptId, modifier).run()) as {
        meta?: { changes?: number };
      };
      return result.meta?.changes ?? 0;
    },
  };
}
