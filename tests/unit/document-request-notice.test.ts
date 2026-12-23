import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost as intake } from '../../functions/api/contact/document-request';
import { onRequestPost as retry } from '../../functions/api/contact/document-notice';
import { decryptStored } from '../../src/lib/document-request/crypto';
import { purgeExpired } from '../../src/lib/document-request/database';
import { resetGuardForTests } from '../../src/lib/document-request/guard';
import type { NoticeEnv } from '../../src/lib/document-request/notice';
import { createMemoryD1Binding } from '../helpers/documentRequestSqlite';

// Slack の送り役と Resend は、記録するだけの代わりに差し替える。本物の宛先へは 1 件も送らない。

const SECRET = 's'.repeat(40);
const NOW = Date.parse('2027-01-12T10:00:00+09:00');
const form = {
  name: '山田太郎',
  email: 'taro@example.com',
  company: '株式会社テスト',
  consent: true,
  locale: 'ja',
  formToken: 'a'.repeat(32),
  pagePath: '/pricing/',
  documentId: 'grift-cli-overview',
};

type FetchInit = NonNullable<Parameters<typeof fetch>[1]>;
type Row = Record<string, string | number | null>;

function setup(overrides: Partial<NoticeEnv> = {}, upTo?: string) {
  const { binding, sqlite } = createMemoryD1Binding(upTo);
  const h = {
    sqlite,
    relay: [] as Array<{ url: string; auth: string | null; body: Record<string, unknown> }>,
    emails: [] as Array<{ key: string | null; body: Record<string, unknown> }>,
    relayReply: (receiptId: unknown) => Response.json({ ok: true, receiptId }),
    emailStatus: 200,
    env: {} as NoticeEnv,
    notice: () => sqlite.prepare('SELECT * FROM document_notice').get() as Row | undefined,
    stored: () =>
      sqlite.prepare('SELECT submission_json FROM document_request_intake').get() as {
        submission_json: string;
      },
  };
  h.env = {
    DOCUMENT_REQUEST_DB: binding,
    NOTICE_RELAY: {
      fetch: (async (url: string, init: FetchInit) => {
        const body = JSON.parse(String(init.body)) as Record<string, unknown>;
        h.relay.push({ url, auth: new Headers(init.headers).get('authorization'), body });
        return h.relayReply(body.receiptId);
      }) as unknown as typeof fetch,
    },
    SLACK_RELAY_SECRET: SECRET,
    RESEND_API_KEY: 're_test',
    NOTICE_TO_EMAILS: 'staff@example.com, second@example.com',
    NOTICE_FROM_EMAIL: 'noreply@example.com',
    PII_ENCRYPTION_KEY: 'test-key',
    ...overrides,
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: FetchInit) => {
      expect(url).toBe('https://api.resend.com/emails');
      h.emails.push({
        key: new Headers(init.headers).get('Idempotency-Key'),
        body: JSON.parse(String(init.body)) as Record<string, unknown>,
      });
      return new Response('{}', { status: h.emailStatus });
    })
  );
  return h;
}

async function submit(
  env: NoticeEnv,
  values: Record<string, unknown> = {},
  headers: Record<string, string> = {}
): Promise<Response> {
  const pending: Array<Promise<unknown>> = [];
  const response = await intake({
    request: new Request('https://griftai.org/api/contact/document-request', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ ...form, ...values }),
    }),
    env,
    waitUntil: (promise) => void pending.push(promise),
  });
  await Promise.all(pending);
  return response;
}

const callRetry = (env: NoticeEnv, auth = `Bearer ${SECRET}`) =>
  retry({
    request: new Request('https://griftai.org/api/contact/document-notice', {
      method: 'POST',
      headers: { authorization: auth },
    }),
    env,
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  resetGuardForTests();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('資料請求の通知', () => {
  it('新しい受付を Slack の送り役とメールへ 1 回ずつ送り、控えを済みにする', async () => {
    const h = setup();
    const response = await submit(h.env);
    const { receiptId, ...rest } = (await response.json()) as { receiptId: string };
    expect(response.status).toBe(200);
    expect(rest).toEqual({
      ok: true,
      status: 'stored',
      delivered: false,
      duplicate: false,
      downloadUrl: null,
      mail: false,
    });

    expect(h.relay).toHaveLength(1);
    expect(h.relay[0]).toMatchObject({
      url: 'https://cor-notice-slack-relay.internal/notify',
      auth: `Bearer ${SECRET}`,
    });
    // 送り役の検査（schema.ts の validateIntake）は、この並びの項目だけを受け付ける。
    expect(h.relay[0].body).toEqual({
      receiptId,
      label: 'document-request',
      site: 'griftai.org',
      document: 'grift-cli-overview',
      locale: 'ja',
      company: '株式会社テスト',
      role: '',
      purpose: '',
      entryPath: '/pricing/',
      requestedAt: NOW / 1000,
    });
    expect(h.emails).toHaveLength(1);
    expect(h.emails[0].body).toMatchObject({
      from: 'noreply@example.com',
      to: ['staff@example.com', 'second@example.com'],
      reply_to: 'taro@example.com',
      subject: `[資料請求] griftai.org 受付 ${receiptId}`,
    });
    expect(h.emails[0].body.text).toContain('氏名: 山田太郎');
    expect(h.notice()).toMatchObject({ state: 'sent', email_state: 'sent', attempts: 0 });
  });

  it('Slack と控えに、氏名とメールアドレスを渡さない', async () => {
    const h = setup();
    await submit(h.env);
    const visible = JSON.stringify([h.relay[0].body, h.notice()]);
    expect(visible).not.toContain('山田太郎');
    expect(visible).not.toContain('taro@example.com');
    expect(String(h.notice()?.meta_json)).not.toContain('株式会社テスト');
  });

  it('同じ申込の再送では、もう一度送らない', async () => {
    const h = setup();
    await submit(h.env);
    expect((await submit(h.env)).status).toBe(202);
    expect([h.relay.length, h.emails.length]).toEqual([1, 1]);
  });

  it('通知の設定が無ければ、受付だけをする', async () => {
    const h = setup({ NOTICE_RELAY: undefined, RESEND_API_KEY: undefined });
    expect((await submit(h.env)).status).toBe(200);
    expect(h.notice()).toBeUndefined();
    expect([h.relay.length, h.emails.length]).toEqual([0, 0]);
  });

  it('片方だけの設定なら、もう片方は off と残す', async () => {
    const h = setup({ SLACK_RELAY_SECRET: 'short' });
    await submit(h.env);
    expect(h.relay).toHaveLength(0);
    expect(h.notice()).toMatchObject({ state: 'off', email_state: 'sent' });
  });

  it('送り役が断っても受付は成功し、再送の時刻と理由を残す', async () => {
    const h = setup();
    h.relayReply = () => Response.json({ ok: false, retryAfterSeconds: 3600 }, { status: 503 });
    expect((await submit(h.env)).status).toBe(200);
    expect(h.notice()).toMatchObject({
      state: 'pending',
      attempts: 1,
      last_error: 'relay_503',
      next_attempt_at: NOW / 1000 + 3600,
    });
  });

  it('別の受付番号の返事は、届いたことにしない', async () => {
    const h = setup();
    h.relayReply = () => Response.json({ ok: true, receiptId: 'R-20270112-ffff' });
    await submit(h.env);
    expect(h.notice()).toMatchObject({ state: 'pending', attempts: 1 });
  });

  it('控えの表がまだ無くても、受付と 1 回目の通知は止まらない', async () => {
    const h = setup({}, '0001');
    expect((await submit(h.env)).status).toBe(200);
    expect([h.relay.length, h.emails.length]).toEqual([1, 1]);
  });

  it('入力の改行で、メールに偽の行を足せない', async () => {
    const h = setup();
    await submit(h.env, { company: 'A社\nメール: fake@example.com' });
    const lines = String(h.emails[0].body.text).split('\n');
    expect(lines.filter((line) => line.startsWith('メール: '))).toEqual([
      'メール: taro@example.com',
    ]);
  });
});

describe('通知メールの再送（/api/contact/document-notice）', () => {
  it('合図の値が違えば 401 で、何も送らない', async () => {
    const h = setup();
    for (const auth of ['', 'Bearer wrong', `Bearer ${SECRET}x`]) {
      expect((await callRetry(h.env, auth)).status).toBe(401);
    }
    expect((await callRetry({ ...h.env, SLACK_RELAY_SECRET: undefined })).status).toBe(401);
    expect(h.emails).toHaveLength(0);
  });

  it('時刻を過ぎた分だけを、同じ内容と同じキーで送り直す', async () => {
    const h = setup();
    h.emailStatus = 500;
    await submit(h.env);
    expect(h.notice()).toMatchObject({ email_state: 'pending', email_attempts: 1 });

    expect(await (await callRetry(h.env)).json()).toEqual({ ok: true, sent: 0, failed: 0 });
    expect(h.emails).toHaveLength(1);

    vi.setSystemTime(NOW + 15 * 60_000);
    h.emailStatus = 200;
    expect(await (await callRetry(h.env)).json()).toEqual({ ok: true, sent: 1, failed: 0 });
    expect(h.emails[1]).toEqual(h.emails[0]);
    expect(h.notice()).toMatchObject({ email_state: 'sent' });
  });

  it('5 回失敗したら打ち切る', async () => {
    const h = setup();
    h.emailStatus = 500;
    await submit(h.env);
    for (let hour = 1; hour <= 12; hour++) {
      vi.setSystemTime(NOW + hour * 4 * 3_600_000);
      await callRetry(h.env);
    }
    expect(h.emails).toHaveLength(5);
    expect(h.notice()).toMatchObject({ email_state: 'failed', email_attempts: 5 });
  });

  it('暗号化の鍵が無くて読めない行は残し、応答に内容を出さない', async () => {
    const h = setup();
    h.emailStatus = 500;
    await submit(h.env);
    vi.setSystemTime(NOW + 3_600_000);
    const response = await callRetry({ ...h.env, PII_ENCRYPTION_KEY: undefined });
    expect(await response.json()).toEqual({ ok: true, sent: 0, failed: 1 });
    expect(h.notice()).toMatchObject({ email_state: 'pending' });
  });
});

describe('受付の保存と入口の検査', () => {
  it('鍵があれば暗号化して保存し、同じ鍵で読める', async () => {
    const h = setup();
    await submit(h.env);
    const stored = h.stored().submission_json;
    expect(stored).toMatch(/^v1\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/);
    expect(JSON.parse(await decryptStored('test-key', stored))).toMatchObject({
      email: 'taro@example.com',
      company: '株式会社テスト',
    });
    await expect(decryptStored('other-key', stored)).rejects.toThrow();
  });

  it('90 日を過ぎた受付と控えだけを消す', async () => {
    const h = setup();
    await submit(h.env);
    const day = 86_400;
    await purgeExpired(h.env.DOCUMENT_REQUEST_DB!, NOW / 1000 + 80 * day);
    expect(h.notice()).toBeDefined();
    // 受付の created_at は SQLite の現在時刻で入るため、ずらして確かめる。
    h.sqlite.exec("UPDATE document_request_intake SET created_at = '2027-01-12 01:00:00'");
    await purgeExpired(h.env.DOCUMENT_REQUEST_DB!, NOW / 1000 + 91 * day);
    expect(h.notice()).toBeUndefined();
    expect(h.stored()).toBeUndefined();
  });

  it('別のサイトからの送信は 403', async () => {
    const h = setup();
    expect((await submit(h.env, {}, { origin: 'https://evil.example' })).status).toBe(403);
    expect((await submit(h.env, {}, { origin: 'null' })).status).toBe(403);
    expect((await submit(h.env, {}, { origin: 'https://griftai.org' })).status).toBe(200);
  });

  it('同じ接続元の 6 回目は 429、10 分たてば受け付ける', async () => {
    const h = setup();
    const from = { 'cf-connecting-ip': '192.0.2.1' };
    const send = (n: number) => submit(h.env, { formToken: String(n).repeat(32) }, from);
    for (let n = 1; n <= 5; n++) expect((await send(n)).status).toBe(200);
    expect((await send(6)).status).toBe(429);
    vi.setSystemTime(NOW + 10 * 60_000);
    expect((await send(6)).status).toBe(200);
  });

  it('大きすぎる本文と長すぎる項目は 400', async () => {
    const h = setup();
    expect((await submit(h.env, { extra: 'x'.repeat(9000) })).status).toBe(400);
    expect((await submit(h.env, { company: 'x'.repeat(201) })).status).toBe(400);
    expect((await submit(h.env, { name: 'x'.repeat(101) })).status).toBe(400);
    expect(h.stored()).toBeUndefined();
  });
});
