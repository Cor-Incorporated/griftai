import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestGet, onRequestPost as press } from '../../functions/api/contact/document';
import { onRequestPost as retry } from '../../functions/api/contact/document-notice';
import { onRequestPost as intake } from '../../functions/api/contact/document-request';
import { purgeExpired } from '../../src/lib/document-request/database';
import { resetGuardForTests } from '../../src/lib/document-request/guard';
import {
  DOCUMENT_LINK_MAX_DOWNLOADS,
  DOCUMENT_LINK_TTL_SECONDS,
  DOCUMENT_MAIL_LINK_TTL_SECONDS,
} from '../../src/lib/document-request/link';
import { createMemoryD1Binding } from '../helpers/documentRequestSqlite';

// 請求した方への自動返信。Turnstile と Resend は代わりのもので、本物へは 1 件も送らない。
const NOW = Date.parse('2027-01-12T10:00:00+09:00');
const SECRET = 's'.repeat(40);
const base = {
  name: '山田太郎',
  email: 'Taro@example.com',
  company: '株式会社テスト',
  consent: true,
  locale: 'ja',
  formToken: 'a'.repeat(32),
  turnstileToken: 'token',
};
type Sent = { to: string[]; from: string; reply_to: string; subject: string; text: string };
type FetchInit = NonNullable<Parameters<typeof fetch>[1]>;

function setup(overrides: Record<string, unknown> = {}, upTo?: string) {
  const { binding, sqlite } = createMemoryD1Binding(upTo);
  const h = {
    sqlite,
    mails: [] as Array<Sent & { key: string | null }>,
    checks: [] as URLSearchParams[],
    mailStatus: 200,
    verdict: { success: true, action: 'document-request', hostname: 'griftai.org' } as object,
    env: {
      DOCUMENT_REQUEST_DB: binding,
      DOCUMENTS: {
        get: () => Promise.resolve({ body: new Response('%PDF-ja').body!, size: 7 }),
      },
      DOCUMENT_LINK_SECRET: 'document-link-secret-for-tests-only-0001',
      TURNSTILE_SECRET: 'turnstile-test',
      SLACK_RELAY_SECRET: SECRET,
      RESEND_API_KEY: 're_test',
      NOTICE_TO_EMAILS: 'staff@example.com, second@example.com',
      NOTICE_FROM_EMAIL: 'noreply@example.com',
      PII_ENCRYPTION_KEY: 'test-key',
      ...overrides,
    },
    row: () => sqlite.prepare('SELECT * FROM document_applicant_mail').get(),
    count: () =>
      sqlite.prepare('SELECT SUM(download_count) AS n FROM document_request_intake').get()?.n,
  };
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: FetchInit) => {
      if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        h.checks.push(new URLSearchParams(init.body as URLSearchParams));
        return Promise.resolve(Response.json(h.verdict));
      }
      expect(url).toBe('https://api.resend.com/emails');
      const mail = JSON.parse(String(init.body)) as Sent;
      // 担当への通知は document-request-notice.test.ts が見る
      if (mail.to[0] === 'staff@example.com') return Promise.resolve(new Response('{}'));
      h.mails.push({ ...mail, key: new Headers(init.headers).get('Idempotency-Key') });
      return Promise.resolve(new Response('{}', { status: h.mailStatus }));
    })
  );
  return h;
}
type Harness = ReturnType<typeof setup>;

const submit = async (h: Harness, values: Record<string, unknown> = {}) => {
  const response = await intake({
    request: new Request('https://griftai.org/api/contact/document-request', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: 'https://griftai.org' },
      body: JSON.stringify({ ...base, ...values }),
    }),
    env: h.env,
  });
  return (await response.json()) as {
    ok: boolean;
    mail: boolean;
    receiptId: string;
    downloadUrl: string | null;
  };
};
const runRetry = (h: Harness) =>
  retry({
    request: new Request('https://griftai.org/api/contact/document-notice', {
      method: 'POST',
      headers: { authorization: `Bearer ${SECRET}` },
    }),
    env: h.env,
  });
const linkOf = (mail: Sent) => mail.text.match(/https:\/\/griftai\.org\/api\/\S+/)![0];
const get = (h: Harness, url: string) => onRequestGet({ request: new Request(url), env: h.env });
const post = (h: Harness, url: string) =>
  press({ request: new Request(url, { method: 'POST', headers: { origin: 'null' } }), env: h.env });

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  resetGuardForTests();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('請求した方への自動返信', () => {
  it.each([
    ['ja', '【Cor.】ご請求の資料：Grift 導入検討資料', 'https://griftai.org/privacy/'],
    ['en', 'Your document from Cor.Inc.: Grift product guide', 'https://griftai.org/en/privacy/'],
  ])('%s の請求に、その言語でリンクだけを送る', async (locale, subject, privacy) => {
    const h = setup();
    const { mail, receiptId } = await submit(h, { locale });
    expect(mail).toBe(true);
    expect(h.mails).toHaveLength(1);
    expect(h.mails[0]).toMatchObject({
      to: ['Taro@example.com'],
      from: 'noreply@example.com',
      reply_to: 'staff@example.com',
      subject,
      key: `grift-document-link-${receiptId}`,
    });
    const { text } = h.mails[0]!;
    expect(text).toContain(receiptId);
    expect(text).toContain(privacy);
    expect(text).not.toMatch(/山田|株式会社テスト|example\.com/);
    expect(h.checks[0]?.get('response')).toBe('token');
    expect(h.row()).toMatchObject({ receipt_id: receiptId, state: 'sent', attempts: 1 });
    expect(JSON.stringify(h.row())).not.toMatch(/taro/i);
  });

  it.each([
    ['トークンが無い', { turnstileToken: undefined }, {}],
    ['検証に失敗した', {}, { success: false }],
    [
      '別の入口のトークン',
      {},
      { success: true, action: 'contact-submit', hostname: 'griftai.org' },
    ],
    [
      '別のサイトのトークン',
      {},
      { success: true, action: 'document-request', hostname: 'cor-jp.com' },
    ],
  ])('%sときは送らず、資料は画面で渡す', async (_label, values, verdict) => {
    const h = setup();
    if (Object.keys(verdict).length) h.verdict = verdict;
    const body = await submit(h, values);
    expect(body).toMatchObject({ ok: true, mail: false });
    expect(body.downloadUrl).toContain('/api/contact/document?t=v1.');
    expect(h.mails).toEqual([]);
    expect(h.row()).toBeUndefined();
  });

  it.each([
    ['TURNSTILE_SECRET が無い', { TURNSTILE_SECRET: undefined }, undefined],
    ['RESEND_API_KEY が無い', { RESEND_API_KEY: undefined }, undefined],
    ['控えの表が無い（migration 0004 の適用前）', {}, '0003'],
  ])('%s間も受付は続き、自動返信は送らない', async (_label, env, upTo) => {
    const h = setup(env, upTo);
    expect(await submit(h)).toMatchObject({ ok: true, mail: false });
    expect(h.mails).toEqual([]);
  });

  it('同じ宛先へは 24 時間に 1 通まで。大文字と小文字は同じ宛先とみなす', async () => {
    const h = setup();
    await submit(h);
    const again = { formToken: 'b'.repeat(32), email: 'taro@EXAMPLE.com' };
    expect((await submit(h, again)).mail).toBe(false);
    expect((await submit(h, { formToken: 'c'.repeat(32), email: 'other@example.com' })).mail).toBe(
      true
    );
    vi.setSystemTime(NOW + 24 * 3600 * 1000);
    expect((await submit(h, { ...again, formToken: 'd'.repeat(32) })).mail).toBe(true);
    expect(h.mails).toHaveLength(3);
  });

  it('届かなければ 15 分後に同じ内容を 1 回だけ送り直し、だめなら failed を残す', async () => {
    const h = setup();
    h.mailStatus = 500;
    await submit(h);
    expect(h.row()).toMatchObject({ state: 'pending', attempts: 1 });
    await runRetry(h);
    expect(h.mails).toHaveLength(1);
    vi.setSystemTime(NOW + 15 * 60 * 1000);
    expect((await runRetry(h)).status).toBe(200);
    expect(h.mails).toHaveLength(2);
    expect(h.mails[1]).toEqual(h.mails[0]);
    expect(h.row()).toMatchObject({ state: 'failed', attempts: 2 });
    vi.setSystemTime(NOW + 60 * 60 * 1000);
    await runRetry(h);
    expect(h.mails).toHaveLength(2);
  });

  it('保存期間を過ぎた控えを消す', async () => {
    const h = setup();
    await submit(h);
    await purgeExpired(h.env.DOCUMENT_REQUEST_DB, NOW / 1000 + 90 * 86400 - 1);
    expect(h.row()).toBeDefined();
    await purgeExpired(h.env.DOCUMENT_REQUEST_DB, NOW / 1000 + 90 * 86400 + 1);
    expect(h.row()).toBeUndefined();
  });
});

describe('メールのリンク', () => {
  it('開くと確認ページだけを返し、ボタンで PDF を渡して数える', async () => {
    const h = setup();
    await submit(h);
    const url = linkOf(h.mails[0]!);
    const page = await get(h, url);
    expect(page.status).toBe(200);
    expect(page.headers.get('cache-control')).toBe('private, no-store');
    expect(page.headers.get('referrer-policy')).toBe('no-referrer');
    const html = await page.text();
    expect(html).toContain('<form method="post"><button type="submit">資料をダウンロードする');
    expect(html).not.toMatch(/<script|googletagmanager|clarity/);
    expect(h.count()).toBe(0);
    const pdf = await post(h, url);
    expect(pdf.headers.get('content-type')).toBe('application/pdf');
    expect(h.count()).toBe(1);
  });

  it('画面のリンクが切れたあとも 7 日間使え、過ぎると入力し直す案内を返す', async () => {
    const h = setup();
    const { downloadUrl } = await submit(h);
    const url = linkOf(h.mails[0]!);
    vi.setSystemTime(NOW + DOCUMENT_LINK_TTL_SECONDS * 1000);
    expect((await get(h, `https://griftai.org${downloadUrl}`)).status).toBe(410);
    vi.setSystemTime(NOW + DOCUMENT_MAIL_LINK_TTL_SECONDS * 1000 - 1000);
    expect((await post(h, url)).status).toBe(200);
    vi.setSystemTime(NOW + DOCUMENT_MAIL_LINK_TTL_SECONDS * 1000);
    expect((await get(h, url)).status).toBe(410);
    expect((await post(h, url)).status).toBe(410);
  });

  it('画面とメールの取得を合わせて 10 回まで。用途を書き換えた鍵は開けない', async () => {
    const h = setup();
    const { downloadUrl } = await submit(h);
    const screen = `https://griftai.org${downloadUrl}`;
    const url = linkOf(h.mails[0]!);
    expect((await post(h, screen)).status).toBe(404);
    expect((await get(h, url.replace('t=m1.', 't=v1.'))).status).toBe(404);
    for (let i = 0; i < DOCUMENT_LINK_MAX_DOWNLOADS; i++) {
      expect((await (i % 2 ? post(h, url) : get(h, screen))).status).toBe(200);
    }
    expect((await post(h, url)).status).toBe(410);
    expect((await get(h, screen)).status).toBe(410);
  });
});
