-- 資料請求の通知の控え（Slack と、社内への通知メール）。
-- 送り役（corsweb2024 の workers/notice-slack-relay）が同じ表を読み、Slack の再送と毎朝の点検をする。
-- 列を変えるときは、送り役の src/__tests__/scheduled-kit.ts の表も直す。
-- 会社名・氏名・メールアドレスは置かない。document_request_intake と同じく 90 日で消す。

CREATE TABLE IF NOT EXISTS document_notice (
  receipt_id TEXT PRIMARY KEY,
  -- pending / sent / emailed（Slack に届かず、送り役がメールで代えた）/ failed / off（受付のときに未設定）
  state TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at INTEGER NOT NULL,
  sent_at INTEGER,
  last_error TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  -- pending / sent / failed / off
  email_state TEXT NOT NULL DEFAULT 'pending',
  email_attempts INTEGER NOT NULL DEFAULT 0,
  email_next_attempt_at INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_document_notice_due ON document_notice (state, next_attempt_at);
CREATE INDEX IF NOT EXISTS idx_document_notice_email_due ON document_notice (email_state, email_next_attempt_at);
CREATE INDEX IF NOT EXISTS idx_document_request_intake_created ON document_request_intake (created_at);
