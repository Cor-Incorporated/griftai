-- 資料のダウンロードの記録（期限つきのリンク）。最初に取得した時刻（unix 秒）と、取得した回数だけを持つ。
-- 保存期間は受付の行と同じ 90 日。
ALTER TABLE document_request_intake ADD COLUMN downloaded_at INTEGER;
ALTER TABLE document_request_intake ADD COLUMN download_count INTEGER NOT NULL DEFAULT 0;
