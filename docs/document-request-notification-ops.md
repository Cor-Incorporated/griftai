# 資料請求通知（運用）

## 配信契約

| 方式 | sink の要件 | ambiguous（sink 2xx 後にローカル commit 失敗） |
|------|-------------|--------------------------------------------------|
| **legacy（既定）** | HTTP 2xx のみ | **fail-closed**。自動 POST 再送なし。運用が解消する。 |
| **v1 idempotent** | 2xx + JSON `grift-document-request-notify-v1` と `outcome: accepted\|duplicate` | 安全窓（既定 3600 秒）内のみ **同一 idempotency key** で POST 再試行可。sink 外の重複排除は **未保証**。 |

リクエストヘッダ: `X-Grift-Idempotency-Key: <receipt_id>`

## ambiguous の解消（コード）

`resolveDocumentRequestNotificationAmbiguity(receiptId, resolution)`:

- `never_delivered` — sink に届いていないと確認 → `pending`（通常 retry 対象）
- `sink_confirmed` — sink 側に記録ありと確認 → `queued`（POST なし）

一覧: D1 `status = 'ambiguous'`（`listAmbiguousReceiptIds`）

## PDF 配布

- 安定直リンク: `DOCUMENT_REQUEST_STABLE_PDF_HREF`（`src/config/document-request-pdf-delivery.ts`）
- 承認最新の vanity / Drive: `documentRequestApprovedLatestPdf.driveFileId` が空の間は **無効**（URL を推測しない）