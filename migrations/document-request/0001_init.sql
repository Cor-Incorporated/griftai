-- Grift 資料請求の受付（D1 / ローカル SQLite で同一スキーマ）。
-- このリリース（#188 フォーム単体）では通知は常に無効。通知キューのテーブルと
-- cron 用の索引は持たない（通知 lane を改めて受入するときに、別 migration で足す）。

CREATE TABLE IF NOT EXISTS document_request_intake (
  idempotency_key TEXT PRIMARY KEY NOT NULL,
  receipt_id TEXT NOT NULL UNIQUE,
  submission_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
