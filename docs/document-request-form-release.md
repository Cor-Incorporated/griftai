# 資料請求フォーム単体のリリース候補（#188）

#188 の検証済み導線（47578e8、ブラウザの受入調査と CI 49719530136 の選択子更新）から、
フォーム単体の候補を origin/develop（9021287）に作り直したもの。名前を付けた receiver、
cron、relay worker は配備されたことがなく、この候補にも含めない。

## 範囲

- 公開導線: 各ページの DocumentDownload → DocumentRequestForm（`#document-request`）→
  `POST /api/contact/document-request` → D1（`document_request_intake`）→
  送信後にその場で PDF の取得を開始（`/downloads/grift-cli-overview.pdf`）。
- ヒーローの資料CTAはフォームへの案内。旧の直接 PDF URL は DocumentDownload 内の
  `data-legacy-document-pdf` のリンク（受付なし）と `public/_redirects` の 302 で維持する。
  PDF 本体（2026-12-14 承認版・12ページ・36,214,468 byte）は byte 未変更。
- 同じ申込（フォームトークンと内容の SHA-256）を再送すると、同じ受付IDを 202 で返す
  （`idempotency_key` 主キー。重複行は作らない）。
- 受付の入力欄は 44px 以上。結果は `role="status"` で読み上げ、フラグメント移動時に
  フォーカスをフォームに置く（`scroll-mt-24` 付きのアンカー）。
- `pagePath` はフォームを置く固定パスと記事系の prefix だけを記録する
  （`DOCUMENT_REQUEST_ENTRY_PATHS` / `DOCUMENT_REQUEST_ENTRY_PREFIXES`）。
  受付 API も同じ許可列表を検査し、一致しない `pagePath` は空として記録する
  （クライアントだけの約束にしない）。

## 通知は常に無効

- このリリースに通知の URL・環境変数・service binding・cron エンドポイント・
  relay worker は存在しない。受付の経路（Pages Function と intake）は外への fetch を
  1 本も持たない。migration に通知キューのテーブルは無い。
- 検査: `tests/unit/document-request-intake-without-notify.test.ts`（名前の不在・
  fetch の不在・cron/relay の不在を静的に検査する）。
- 通知（relay・cron・再送窓）は別 lane（`feat/grift-document-request-d1-retry` 系）で
  改めて受入する。この候補には部分的にも入れない。ブランチ全体の merge はしない。

## 配備しないもの

- `wrangler.toml` は binding 名と migration の参照用（database_id はプレースホルダ）。
  配備、`wrangler d1 execute --remote`、シークレット登録はこの候補の外（人間ゲート）。
  `pages_build_output_dir` は意図的に持たせない。この鍵がある wrangler.toml は、
  Cloudflare Pages の Git integration が checkout の配備設定として読み得る。
  この候補の wrangler.toml は配備に使わないので、この鍵を後から足さない
  （tests/unit/document-request-intake-without-notify.test.ts が鍵の不在を検査する）。
- D1 の実 DB の用意と `DOCUMENT_REQUEST_DB` binding の接続は、配備前に人が行う。
  binding が無いときの受付 API は 503（`db_unconfigured`）を返す。
- 受付 API の spam 対策はハニーポットだけ。CSRF や大量送信の扱いは、
  配備ゲートで運用として決める（この候補のコードには含めない）。

## 検証

- `npm run check`（lint・format・astro check・CTA/metrics/terms/cms の各ゲート）
- `npm run test:unit`（受付・重複・永続化・フォームと PDF の契約・配布設定・文言）
- `npm run test:release:document-request`（承認原本 PDF の SHA 検査。fixture が無いと
  失敗して、release 前に `tests/fixtures/approved/grift-cli-overview-approved.pdf` の
  配置を要求する。fixture はリポに含めない）
- ブラウザの E2E（`npm run test:e2e` / `test:e2e:a11y`）は CI の e2e-smoke / a11y ジョブが
  権威ゲート。選択子の更新は 47578e8 で検証済みのものをそのまま使い、緩めていない。

## 差し戻し

- 単一コミットなので `git revert <sha>` 1 件で元どおり。受付 API のファイルと
  フォームの構成要素が消え、`/api/contact/document-request` は 404 に戻る。
- D1 に保存済みの行は revert では消えない（schema の DROP はしない）。保存済み行の
  扱いは運用で別途判断する。
