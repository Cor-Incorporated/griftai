import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { acceptDocumentRequest } from '../../src/lib/document-request/intake';
import { resetDocumentRequestIntakeForTests } from '../helpers/documentRequestSqlite';

// 受付の経路の形を静的に検査する。外へ送るファイルと宛先は、下の DESTINATIONS だけ。
// 以前の案（#188）の通知 URL・シークレット・cron の名前は、どこにも現れない。
// 検査は固定のファイル名でなく、src/lib/document-request・functions・
// migrations/document-request の全体を走査する（あとから足したファイルも漏らさない）。

const NOTIFY_NAMES = [
  'DOCUMENT_REQUEST_NOTIFY_URL',
  'DOCUMENT_REQUEST_NOTIFY_SECRET',
  'DOCUMENT_REQUEST_CRON_SECRET',
  'DOCUMENT_REQUEST_NOTIFY_RELAY',
] as const;

/** 外へ送るファイルと、その中に書いてよい URL。 */
const DESTINATIONS: Record<string, string[]> = {
  '/notice.ts': ['https://api.resend.com/emails', 'https://cor-notice-slack-relay.internal/notify'],
  // 自動返信は notice.ts の宛先（Resend）を使う。ここの URL は本文のリンクの先頭
  '/applicant-mail.ts': ['https://griftai.org'],
  '/turnstile.ts': ['https://challenges.cloudflare.com/turnstile/v0/siteverify'],
};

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
  'src/config/document-download-copy.ts',
  'wrangler.toml.example',
] as const;

const readCandidate = (absolutePath: string): string => readFileSync(absolutePath, 'utf8');

describe('資料請求: 受付の経路の形', () => {
  it('以前の案の通知・cron の名前が 1 つも無い', () => {
    for (const path of [...INTAKE_TREES, ...UI_AND_CONFIG.map((p) => join(ROOT, p))]) {
      const source = readCandidate(path);
      for (const name of NOTIFY_NAMES) {
        expect(source.includes(name), `${path} に ${name} がある`).toBe(false);
      }
    }
  });

  it('外へ送るのは決めたファイルだけで、宛先は送り役・Resend・Turnstile に限る', () => {
    for (const path of INTAKE_TREES) {
      const source = readCandidate(path);
      const urls = source.match(/https?:\/\/[^\s'"`)]+/g) ?? [];
      const allowed = Object.entries(DESTINATIONS).find(([name]) => path.endsWith(name))?.[1];
      if (allowed) {
        expect([...new Set(urls)].sort(), path).toEqual(allowed);
      } else {
        expect(source.includes('fetch('), `${path} に fetch( がある`).toBe(false);
        expect(urls, path).toEqual([]);
      }
    }
  });

  it('公開リポジトリに、Slack の Webhook と社内の宛先を書かない', () => {
    for (const path of [...INTAKE_TREES, join(ROOT, 'wrangler.toml.example')]) {
      const source = readCandidate(path);
      expect(source, path).not.toContain('hooks.slack.com');
      expect(source, path).not.toMatch(/[a-z0-9._-]+@(?:cor-jp\.com|griftai\.org)/i);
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

  it('設定例は D1 と送り役の binding だけで、cron と実際の値を含めない', () => {
    const source = readCandidate(join(ROOT, 'wrangler.toml.example'));
    expect(source).toMatch(/binding = "NOTICE_RELAY"\nservice = "cor-notice-slack-relay"/);
    expect(source).toContain('00000000-0000-0000-0000-000000000000');
    expect(source).not.toMatch(/\bcrons\b/);
    expect(source).not.toMatch(/\[triggers\]/);
    expect(source).not.toMatch(/pages_build_output_dir/);
    expect(source).toMatch(/binding = "DOCUMENT_REQUEST_DB"/);
    // 配備しない宣言がファイルの先頭にある（参照用であることを設定自体が述べる）
    expect(source.indexOf('配備は行わない')).toBeGreaterThanOrEqual(0);
  });

  it('通知の控えの表に、会社名・氏名・メールアドレスの列を作らない', () => {
    const source = readCandidate(join(ROOT, 'migrations/document-request/0002_notice.sql'));
    const columns = [...source.matchAll(/^ {2}([a-z_]+) (?:TEXT|INTEGER)/gm)].map((m) => m[1]);
    expect(columns).toEqual([
      'receipt_id',
      'state',
      'attempts',
      'next_attempt_at',
      'sent_at',
      'last_error',
      'meta_json',
      'created_at',
      'email_state',
      'email_attempts',
      'email_next_attempt_at',
    ]);
  });

  it('受付は db だけで動き、通知の設定を要らない', async () => {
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
