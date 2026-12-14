-- Grift 資料請求の受付・通知キュー状態（D1 / ローカル SQLite で同一スキーマ）

CREATE TABLE IF NOT EXISTS document_request_intake (
  idempotency_key TEXT PRIMARY KEY NOT NULL,
  receipt_id TEXT NOT NULL UNIQUE,
  submission_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS document_request_notification (
  receipt_id TEXT PRIMARY KEY NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'pending', 'ambiguous')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  sink_contract TEXT NOT NULL DEFAULT 'none',
  sink_ack_at TEXT,
  first_post_started_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (receipt_id) REFERENCES document_request_intake (receipt_id)
);

CREATE INDEX IF NOT EXISTS document_request_notification_pending_idx
  ON document_request_notification (status)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS document_request_notification_ambiguous_idx
  ON document_request_notification (status)
  WHERE status = 'ambiguous';