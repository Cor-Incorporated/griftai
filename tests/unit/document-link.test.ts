import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestGet } from '../../functions/api/contact/document';
import { onRequestPost } from '../../functions/api/contact/document-request';
import {
  DOCUMENT_LINK_MAX_DOWNLOADS,
  DOCUMENT_LINK_TTL_SECONDS,
  signDocumentLink,
  type DocumentBucket,
} from '../../src/lib/document-request/link';
import { createMemoryD1Binding } from '../helpers/documentRequestSqlite';

// 資料の期限つきリンク。実 R2・実 D1 は使わない。
const NOW = new Date('2026-12-23T06:00:00Z');
const FILES: Record<string, string> = {
  'documents/grift-product-guide-ja/current.pdf': '%PDF-ja',
  'documents/grift-product-guide-en/current.pdf': '%PDF-en',
};
const bucket = (files = FILES): DocumentBucket => ({
  get: (key) => {
    const body = files[key] === undefined ? null : new Response(files[key]).body;
    return Promise.resolve(body && { body, size: files[key]!.length });
  },
});

const setup = (extra: Record<string, unknown> = {}) => {
  const { binding, sqlite } = createMemoryD1Binding();
  const env = {
    DOCUMENT_REQUEST_DB: binding,
    DOCUMENTS: bucket(),
    DOCUMENT_LINK_SECRET: 'document-link-secret-for-tests-only-0001',
    ...extra,
  };
  const record = () =>
    sqlite.prepare('SELECT downloaded_at, download_count FROM document_request_intake').get();
  return { env, sqlite, record };
};
type Env = ReturnType<typeof setup>['env'];

const base = {
  name: '山田太郎',
  email: 'taro@example.com',
  company: '株式会社テスト',
  consent: true,
  locale: 'ja',
  formToken: 'a'.repeat(32),
};
const send = (env: Env, body: string, contentType = 'application/json') =>
  onRequestPost({
    request: new Request('https://griftai.org/api/contact/document-request', {
      method: 'POST',
      headers: { 'content-type': contentType, origin: 'https://griftai.org' },
      body,
    }),
    env,
  });
const request = async (env: Env, extra: Record<string, unknown> = {}) =>
  (await (await send(env, JSON.stringify({ ...base, ...extra }))).json()) as {
    ok: boolean;
    receiptId: string;
    duplicate: boolean;
    downloadUrl: string | null;
  };
const open = (env: Env, path: string) =>
  onRequestGet({ request: new Request(`https://griftai.org${path}`), env });

const expectPrivateHeaders = (res: Response) => {
  expect(res.headers.get('cache-control')).toBe('private, no-store');
  expect(res.headers.get('referrer-policy')).toBe('no-referrer');
  expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  expect(res.headers.get('x-content-type-options')).toBe('nosniff');
};

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('資料の期限つきリンク', () => {
  it.each([
    ['ja', 'grift-product-guide-ja', '%PDF-ja'],
    ['en', 'grift-product-guide-en', '%PDF-en'],
  ])('%s の受付のあとに、その言語の PDF を渡し、取得を記録する', async (locale, slug, content) => {
    const { env, record } = setup();
    const { downloadUrl } = await request(env, { locale });
    expect(record()).toEqual({ downloaded_at: null, download_count: 0 });
    const res = await open(env, downloadUrl!);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/pdf');
    expect(res.headers.get('content-disposition')).toBe(`attachment; filename="${slug}.pdf"`);
    expectPrivateHeaders(res);
    expect(await res.text()).toBe(content);
    expect(record()).toEqual({ downloaded_at: NOW.getTime() / 1000, download_count: 1 });
  });

  it('URL に名前・会社名・メールを入れない。送り直しでも使えるリンクを返す', async () => {
    const { env } = setup();
    await request(env);
    const second = await request(env);
    expect(second.duplicate).toBe(true);
    const decoded = decodeURIComponent(second.downloadUrl!);
    for (const value of [base.name, base.company, base.email]) {
      expect(decoded).not.toContain(value);
    }
    expect((await open(env, second.downloadUrl!)).status).toBe(200);
  });

  it('1 時間を過ぎると、その言語で入力し直す案内を返し、取得に数えない', async () => {
    const { env, record } = setup();
    const { downloadUrl } = await request(env, { locale: 'en' });
    vi.setSystemTime(NOW.getTime() + DOCUMENT_LINK_TTL_SECONDS * 1000);
    const res = await open(env, downloadUrl!);
    expect(res.status).toBe(410);
    expectPrivateHeaders(res);
    const html = await res.text();
    expect(html).toContain('This link is no longer valid.');
    expect(html).toContain('href="/en/materials/"');
    expect(record()).toMatchObject({ download_count: 0 });
  });

  it('上限の回数まで渡し、並行して開かれても超えない', async () => {
    const { env, record } = setup();
    const { downloadUrl } = await request(env);
    const statuses = await Promise.all(
      Array.from(
        { length: DOCUMENT_LINK_MAX_DOWNLOADS + 3 },
        async () => (await open(env, downloadUrl!)).status
      )
    );
    expect(statuses.filter((status) => status === 200)).toHaveLength(DOCUMENT_LINK_MAX_DOWNLOADS);
    expect(statuses.filter((status) => status === 410)).toHaveLength(3);
    expect(record()).toMatchObject({ download_count: DOCUMENT_LINK_MAX_DOWNLOADS });
  });

  it('書き換えた鍵、別の値で署名した鍵、鍵なしでは開けない', async () => {
    const { env, record } = setup();
    const { downloadUrl, receiptId } = await request(env);
    const key = new URL(downloadUrl!, 'https://griftai.org').searchParams.get('t')!;
    const [version, receipt, slug, expires, signature] = key.split('.');
    const forged = await signDocumentLink('another-secret-value-that-is-long-enough', {
      usage: 'screen',
      receiptId,
      slug: 'grift-product-guide-ja',
      expiresAt: NOW.getTime() / 1000 + 600,
    });
    for (const value of [
      forged,
      [version, receipt, 'grift-product-guide-en', expires, signature].join('.'),
      [version, receipt, 'grift-pitch-deck-ja', expires, signature].join('.'),
      [version, receipt, slug, String(Number(expires) + 1), signature].join('.'),
      [version, 'R-20260101-0000', slug, expires, signature].join('.'),
      [version, receipt, slug, expires, ''].join('.'),
      `${key}.x`,
      'x'.repeat(5000),
      '',
    ]) {
      const res = await open(env, `/api/contact/document?t=${encodeURIComponent(value)}`);
      expect(res.status, value.slice(0, 80)).toBe(404);
      expectPrivateHeaders(res);
    }
    expect(record()).toMatchObject({ download_count: 0 });
  });

  it('受付の行が消えたあとは、期限内の鍵でも渡さない', async () => {
    const { env, sqlite } = setup();
    const { downloadUrl } = await request(env);
    sqlite.exec('DELETE FROM document_request_intake');
    expect((await open(env, downloadUrl!)).status).toBe(410);
  });

  it('PDF が置かれていないときは 503 を返し、取得に数えない', async () => {
    const { env, record } = setup({ DOCUMENTS: bucket({}) });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { downloadUrl } = await request(env);
    const res = await open(env, downloadUrl!);
    expect(res.status).toBe(503);
    expectPrivateHeaders(res);
    expect(log).toHaveBeenCalledWith('document-request:download_unavailable');
    expect(record()).toMatchObject({ download_count: 0 });
  });

  it.each([
    ['R2 が無い', { DOCUMENTS: undefined }],
    ['署名の値が無い', { DOCUMENT_LINK_SECRET: undefined }],
    ['署名の値が短い', { DOCUMENT_LINK_SECRET: 'short' }],
  ])('%sときも受付は残し、リンクは渡さない', async (_label, extra) => {
    const { env, record } = setup(extra);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await request(env)).toMatchObject({ ok: true, downloadUrl: null });
    expect(log).toHaveBeenCalledWith('document-request:link_unavailable');
    expect(record()).toBeDefined();
  });

  it('おとり欄に入力があった送信には、リンクを返さない', async () => {
    const { env } = setup();
    const body = await request(env, { website: 'https://spam.example' });
    expect(body).toMatchObject({ ok: true, receiptId: '', downloadUrl: null });
  });
});

describe('JavaScript を使わない送信', () => {
  const form = (extra: Record<string, string> = {}) =>
    new URLSearchParams({
      name: '<b>山田</b>',
      email: 'taro@example.com',
      company: '',
      consent: 'yes',
      locale: 'ja',
      formToken: '',
      ...extra,
    }).toString();
  const type = 'application/x-www-form-urlencoded;charset=UTF-8';

  it('受付番号と期限つきのリンクをページで返す', async () => {
    const { env } = setup();
    const res = await send(env, form({ locale: 'en' }), type);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const html = await res.text();
    expect(html).toContain('<html lang="en">');
    expect(html).not.toContain('taro@example.com');
    const url = html.match(/href="(\/api\/contact\/document\?t=[^"]+)"/)?.[1];
    expect((await open(env, url!)).status).toBe(200);
  });

  it('入力の誤りは、その言語のページで返し、保存しない', async () => {
    const { env, record } = setup();
    const res = await send(env, form({ email: 'x' }), type);
    expect(res.status).toBe(400);
    expect(await res.text()).toContain('メールアドレスを確認してください。');
    expect(record()).toBeUndefined();
  });
});
