import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { acceptDocumentRequest } from '../../src/lib/document-request/intake';
import { resetDocumentRequestIntakeForTests } from '../helpers/documentRequestSqlite';

// このリリース（#188 フォーム単体）では通知は常に無効。legacy の通知 URL・シークレット、
// relay の binding、cron の名前は、候補の表面のどこにも現れないことを静的に検査する。
// 受付の経路（Pages Function と intake）は外への fetch を 1 本も持たない。
// 検査は固定のファイル名でなく、src/lib/document-request・functions・
// migrations/document-request の全体を走査する（あとから足したファイルも漏らさない）。

const NOTIFY_NAMES = [
  'DOCUMENT_REQUEST_NOTIFY_URL',
  'DOCUMENT_REQUEST_NOTIFY_SECRET',
  'DOCUMENT_REQUEST_CRON_SECRET',
  'DOCUMENT_REQUEST_NOTIFY_RELAY',
] as const;

const ROOT = resolve(__dirname, '../..');

const listFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(join(dir, entry.name)) : [join(dir, entry.name)]
  );

// 受付のライブラリ・Pages Functions・migration は、ディレクトリごと走査する。
const INTAKE_TREES = [
  ...listFiles(join(ROOT, 'src/lib/document-request')),
  ...listFiles(join(ROOT, 'functions')),
  ...listFiles(join(ROOT, 'migrations/document-request')),
] as const;

// UI と設定は、公開導線を構成するファイルを個別に走査する。
const UI_AND_CONFIG = [
  'src/components/common/DocumentRequestForm.astro',
  'src/components/common/DocumentDownload.astro',
  'src/config/document-request.ts',
  'src/config/document-request-copy.ts',
  'src/config/document-request-pdf-delivery.ts',
  'src/config/document-download-copy.ts',
  'wrangler.toml.example',
] as const;

const readCandidate = (absolutePath: string): string => readFileSync(absolutePath, 'utf8');

describe('資料請求: 通知はこのリリースでは常に無効', () => {
  it('受付の表面に通知・cron の名前が 1 つも無い', () => {
    for (const path of [...INTAKE_TREES, ...UI_AND_CONFIG.map((p) => join(ROOT, p))]) {
      const source = readCandidate(path);
      for (const name of NOTIFY_NAMES) {
        expect(source.includes(name), `${path} に ${name} がある`).toBe(false);
      }
    }
  });

  it('受付の経路（src/lib/document-request と functions の全体）は外へ fetch しない', () => {
    for (const path of INTAKE_TREES) {
      expect(readCandidate(path).includes('fetch('), `${path} に fetch( がある`).toBe(false);
    }
  });

  it('cron のエンドポイントと relay worker は存在しない', () => {
    expect(existsSync(join(ROOT, 'functions/api/cron'))).toBe(false);
    expect(existsSync(join(ROOT, 'workers/document-request-notify-relay'))).toBe(false);
  });

  it('Pages の既存の設定を上書きするルート設定を置かない', () => {
    for (const name of ['wrangler.toml', 'wrangler.json', 'wrangler.jsonc']) {
      expect(existsSync(join(ROOT, name)), name).toBe(false);
    }
  });

  it('設定例には D1 のみを記載し、service binding と cron を含めない', () => {
    const source = readCandidate(join(ROOT, 'wrangler.toml.example'));
    expect(source).not.toMatch(/\[\[services\]\]/);
    expect(source).not.toMatch(/\bcrons\b/);
    expect(source).not.toMatch(/\[triggers\]/);
    expect(source).not.toMatch(/pages_build_output_dir/);
    expect(source).toMatch(/binding = "DOCUMENT_REQUEST_DB"/);
    // 配備しない宣言がファイルの先頭にある（参照用であることを設定自体が述べる）
    expect(source.indexOf('配備は行わない')).toBeGreaterThanOrEqual(0);
  });

  it('migration に通知キューのテーブルは無い（今後足された migration も走査する）', () => {
    for (const path of INTAKE_TREES.filter((p) => p.includes('migrations'))) {
      const source = readCandidate(path);
      expect(source, `${path} に通知キューのテーブルがある`).not.toContain(
        'document_request_notification'
      );
      expect(source).toContain('document_request_intake');
    }
  });

  it('notify を渡す口が API に無い（db だけで受付できる）', async () => {
    resetDocumentRequestIntakeForTests();
    const res = await acceptDocumentRequest({
      name: 'PDF太郎',
      email: 'pdf@example.com',
      consent: true,
      locale: 'ja',
      formToken: 'b'.repeat(32),
      pagePath: '/contact/',
      documentId: 'grift-cli-overview',
    });
    expect(res).toMatchObject({
      ok: true,
      status: 'stored',
      delivered: false,
      duplicate: false,
    });
    expect(res.ok && res.receiptId.length).toBeGreaterThan(0);
  });
});
