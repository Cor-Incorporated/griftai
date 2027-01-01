# 資料請求フォーム単体のリリース候補（#188）

#188 の検証済み導線（47578e8、ブラウザの受入調査と CI 49719530136 の選択子更新）から、
フォーム単体の候補を origin/develop（9021287）に作り直したもの。社内への通知は、そのあとに足した（下の「社内への通知」）。

## 範囲

- 公開導線: 各ページの DocumentDownload → DocumentRequestForm（`#document-request`）→
  `POST /api/contact/document-request` → D1（`document_request_intake`）→
  送信後に、応答の期限つきの URL（`/api/contact/document?t=…`）からその場で PDF の取得を開始（下の「資料の渡し方」）。
- ヒーローの資料CTAはフォームへの案内。フォームを通さずに PDF を開くリンクは置かない。
  これまでの PDF の URL は、`public/_redirects` の 302 で `/materials/`（英語は `/en/materials/`）へ送る。
- 同じ申込（フォームトークンと内容の SHA-256）を再送すると、同じ受付IDを 202 で返す
  （`idempotency_key` 主キー。重複行は作らない）。
- 受付の入力欄は 44px 以上。結果は `role="status"` で読み上げ、フラグメント移動時に
  フォーカスをフォームに置く（`scroll-mt-24` 付きのアンカー）。
- `pagePath` はフォームを置く固定パスと記事系の prefix だけを記録する
  （`DOCUMENT_REQUEST_ENTRY_PATHS` / `DOCUMENT_REQUEST_ENTRY_PREFIXES`）。
  受付 API も同じ許可列表を検査し、一致しない `pagePath` は空として記録する
  （クライアントだけの約束にしない）。

## 資料の渡し方

PDF は非公開の R2（バケット `cor-documents`、キー `documents/<slug>/current.pdf`）に置く。
slug は `grift-product-guide-ja` と `grift-product-guide-en`。投資家向けの資料は置かない。

- 受付のあとに、受付番号・資料・期限へ署名した鍵つきの URL を返す。1 時間、1 件の受付で 10 回まで使える。
  氏名とメールアドレスは URL に入れない。
- 期限か回数を過ぎた、または受付の行が無いときは 410、鍵が違うときは 404 で、もう一度の入力へ案内する。
- R2 の binding か `DOCUMENT_LINK_SECRET` が無いときも、受付は残す。画面には、資料を表示できなかったことと受付番号を出す。
- 最初に取得した時刻と回数を `document_request_intake` に残す（`0003_download.sql`）。
- JavaScript を使わない送信には、結果と資料のリンクをページで返す。
- 資料を差し替えるときは、R2 の同じキーに上書きし、`src/config/documents.ts` の実測値を直す。

公開の前に、次を済ませる。設定は次の配備から効く。

1. R2 に PDF を 2 本置く。公開の URL（r2.dev・独自ドメイン）は付けない。
2. `migrations/document-request/0003_download.sql` を本番の D1 に当てる。先に当てても、今の受付には影響しない。
3. Pages の設定（Production）に、R2 の binding `DOCUMENTS` とシークレット `DOCUMENT_LINK_SECRET`（`openssl rand -base64 48`）を入れる。
4. このサイトを公開し、フォームから PDF を受け取れることを確かめてから、cor-jp.com の `/assets/` の PDF を外す（corsweb2024）。
   先に外すと、公開前のこのサイトから PDF を渡せなくなる。戻すときは逆の順にする。

## 請求した方への自動返信

ボットの確認（Cloudflare Turnstile）を通った請求にだけ、7 日間使えるリンクをメールで 1 通送る。
送らないときも、受付と画面での受け渡しは変わらない。同じ決まりを cor-jp.com の資料請求でも使う。

- 書くのは、リンク・受付番号・会社の表記・プライバシーポリシーの場所だけ。宣伝と、フォームに入力された名前・会社名は入れない。
- 差出人は `NOTICE_FROM_EMAIL`、返信先は `NOTICE_TO_EMAILS` の 1 つ目。
- 同じ宛先へは、同じ資料につき 24 時間に 1 通まで。宛先は、元に戻せない値にして比べる。
- リンクを開くと確認ページを返し、ボタンを押したときに PDF を渡す。メールの安全検査がリンクを自動で開いても、取得に数えない。
  回数は画面のリンクと合わせて 10 回まで。
- 失敗したら、送り役の合図で 1 回だけ送り直す。それでも届かなければ、送り役の毎朝の点検が受付番号を知らせる。
- 控えは `document_applicant_mail`（`0004_applicant_mail.sql`）。メールアドレスは置かない。
- 検査: `tests/unit/document-applicant-mail.test.ts`（Turnstile と Resend は代わりのもの）。

公開の前に、次を済ませる。

1. `migrations/document-request/0004_applicant_mail.sql` を本番の D1 に当てる。先に当てても、今の受付には影響しない。
2. Turnstile のウィジェット `cor-contact-submit` のホスト名に `griftai.org` を足す。
3. Pages の設定（Production）に、シークレット `TURNSTILE_SECRET`（このウィジェットの値）を入れる。
4. corsweb2024 の送り役（`workers/notice-slack-relay`）を、自動返信の点検を足した版で配備する。

止めるときは、`TURNSTILE_SECRET` を外して配備し直す。同意の文にはメールで送ることが書いてあるので、長く止めるなら文も戻す。

## 社内への通知

受付を保存したあとに、Slack とメールへ 1 回ずつ送る。設定がそろったものだけ動き、1 つも無ければ受付だけをする。
通知に失敗しても、受付と PDF のダウンロードは止めない。

| 送り先 | 送る内容 | 失敗したとき |
|---|---|---|
| Slack（送り役の Worker `cor-notice-slack-relay` を service binding で呼ぶ） | 会社名、資料、言語、来たページ、受付番号。氏名とメールアドレスは送らない | 送り役の定期実行が、控えの表を読んで送り直す |
| 担当へのメール（Resend） | 返信に要る連絡先を含む全部。返信先は請求した方 | 送り役が 15 分ごとに `/api/contact/document-notice` を呼び、このサイトが送り直す |

- 送り直しは 15 分・30 分・1 時間・3 時間の後で、5 回目の失敗で打ち切る。送り役が毎朝、受付の数と届いた数を突き合わせて知らせる。
- 控えは `document_notice`（`migrations/document-request/0002_notice.sql`）。会社名・氏名・メールアドレスは置かない。
- 送り役のコード・Slack に出る項目・毎朝の点検は、corsweb2024 の `workers/notice-slack-relay` にある。
- 受付の内容は `PII_ENCRYPTION_KEY` があれば暗号化して保存する。鍵を入れる前の行は、そのまま読める。
- 受付から 90 日を過ぎた行は、次の受付のときと、送り役の毎朝の処理で消す。
- 検査: `tests/unit/document-request-notice.test.ts`（送り先は代わりのもの）と `tests/unit/document-request-surface.test.ts`（外へ送るファイルと宛先の一覧）。

### 有効にする順番

どれも担当者が行う。マージだけでは通知は動かない。
この変更を公開する前に、1〜4 をすべて済ませる。設定より先に公開すると、その間の受付は誰にも知らされず、
あとから設定しても送り直されない（控えが `off` になるか、残らない）。鍵だけを先に入れて公開すると、内容は暗号化されて D1 の画面でも読めない。

1. 本番の D1 にたまっている受付を確かめ、まだ返信していない人に対応する。鍵を入れる前の行は暗号化されていないので、このときに読む。
2. migration `0002_notice.sql` を本番の D1 に当てる。先に当てても、今の受付には影響しない。
   名前は管理画面の値に合わせる。

   ```bash
   npx wrangler d1 execute grift-document-request --remote --file=migrations/document-request/0002_notice.sql
   ```

3. 送り役を配備し、秘密の値を入れる。手順は corsweb2024 の `workers/notice-slack-relay/RUNBOOK.md`。
   配備の前に、送り役の `GRIFT_DB` へこの D1 をつなぐ。つながないと、このサイトの再送・毎朝の点検・90 日の削除が動かない。
4. Pages の設定（Production）に、次をまとめて入れる。設定は次の配備から効く。
   - `PII_ENCRYPTION_KEY`（`openssl rand -base64 48`）。控えを安全な場所に残す。なくすと、それまでの受付を読めない。
   - `wrangler.toml.example` の残りの binding・シークレット・変数。`SLACK_RELAY_SECRET` は送り役と同じ値にする。
     英大文字・英小文字・数字・記号のうち 3 種類以上で 32 文字以上が条件（`openssl rand -hex` で作った値は送り役が断る）。
5. プライバシーポリシーの改定（資料請求・Slack・メール送信・90 日）と、この変更を同じリリースで公開する。
   ポリシーに「暗号化して保存」「90 日で削除」と書くので、片方だけを先に出さない。
6. フォームから、会社名「テスト」で 1 件試し、Slack とメールに同じ受付番号が届くことを確かめる。試した行は消す。

止めるときは、Pages の設定から `NOTICE_RELAY` と `RESEND_API_KEY` を外して配備し直す。受付は続く。

## 配備しないもの

- `wrangler.toml.example` は D1 の binding 名と migration を確認するための設定例です。
  `database_id` は仮の値です。配備に使わず、`pages_build_output_dir` も追加しません。
- Pages の既存の binding を維持するため、ルートに `wrangler.toml`、`wrangler.json`、
  `wrangler.jsonc` を置きません。`tests/unit/document-request-surface.test.ts` で確認します。
- 配備前に担当者が既存の `DOCUMENT_REQUEST_DB` の接続先とスキーマを確認します。
  binding がない場合、受付 API は 503（`db_unconfigured`）を返します。
  配備、リモート D1 の操作、シークレットの登録には別途承認が必要です。
- 受付 API は、別のサイトからの送信（403）、8KB を超える本文（400）、同じ接続元から 10 分に 5 回を超える送信（429）を断る。
  回数は実行環境ごとのメモリで数えるため、正確な上限ではない。大量の送信が続くときは Cloudflare の側で止める。

## Grift CLI v1.1.2 の配布候補（2026年12月29日時点）

| 言語 | 受付後の資料 | ページ | バイト | SHA-256 |
| --- | --- | ---: | ---: | --- |
| 日本語 | grift-cli-overview.pdf | 14 | 6334508 | 1593705d2e46375bd7131dca6d8d3fe3bc8f11bc06d04ce5a1dc0b34f0876c68 |
| 英語 | grift-product-guide-en.pdf | 14 | 5362832 | c51242afb0b2e4a59f77e46a9294ee8434811b9e61583dfa59e31b923a463549 |

基準日は CLI 仕様の時点を示す。書き出した日時とは区別する。変更の承認後に両言語の原本を照合し、R2 の旧版を保存してから各言語のファイルと Web の説明を一緒に切り替える。旧 URL の 302 は維持する。日英の受付後に、期限付き URL の PDF が表の SHA-256 と一致することと、14 ページ目のボタンと QR が同じ言語の相談先を開くことを確認する。差し戻すときは配布ファイルと説明を両方とも戻す。

## 検証

- `npm run check`（lint・format・astro check・CTA/metrics/terms/cms の各ゲート）
- `npm run test:unit`（受付・重複・永続化・フォームと PDF の契約・配布設定・文言）
- `npm run test:release:document-request`（承認原本 PDF の SHA 検査。fixture が無いと
  失敗して、release 前に `tests/fixtures/approved/grift-cli-overview-approved.pdf` の
  配置を要求する。fixture はリポに含めない）
- ブラウザの E2E（`npm run test:e2e` / `test:e2e:a11y`）は CI の e2e-smoke / a11y ジョブが
  権威ゲート。選択子の更新は 47578e8 で検証済みのものをそのまま使い、緩めていない。

## 差し戻し

- フォーム単体の変更を設定例への移動も含めてまとめて取り消す。受付 API のファイルと
  フォームの構成要素が消え、`/api/contact/document-request` は 404 に戻る。
- D1 に保存済みの行は revert では消えない（schema の DROP はしない）。保存済み行の
  扱いは運用で別途判断する。
