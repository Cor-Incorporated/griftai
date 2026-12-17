import { afterEach, describe, expect, it } from 'vitest';
import { onRequestPost } from '../../functions/api/contact/document-request';
import {
  createMemoryD1Binding,
  resetDocumentRequestIntakeForTests,
} from '../helpers/documentRequestSqlite';

resetDocumentRequestIntakeForTests();

const TOKEN = 'a'.repeat(32);
const base = {
  name: '山田太郎',
  email: 'taro@example.com',
  company: '株式会社テスト',
  consent: true,
  locale: 'ja',
  formToken: TOKEN,
  pagePath: '/contact/',
  documentId: 'grift-cli-overview',
};

type HandlerEnv = Parameters<typeof onRequestPost>[0]['env'];

function post(body: string, env: Record<string, unknown> = {}): Promise<Response> {
  return onRequestPost({
    request: new Request('https://griftai.org/api/contact/document-request', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    }),
    env: env as HandlerEnv,
  });
}

afterEach(() => {
  resetDocumentRequestIntakeForTests();
});

describe('資料請求 API（/api/contact/document-request）', () => {
  it('D1 binding が無いときは 503 db_unconfigured', async () => {
    const res = await post(JSON.stringify(base));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'db_unconfigured' });
  });

  it('JSON でない本文は 400 invalid', async () => {
    const { binding } = createMemoryD1Binding();
    const res = await post('not-json', { DOCUMENT_REQUEST_DB: binding });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: 'invalid' });
  });

  it('初回は 200 stored、同じ申込の再送は 202 duplicate で同じ受付ID', async () => {
    const { binding } = createMemoryD1Binding();
    const first = await post(JSON.stringify(base), { DOCUMENT_REQUEST_DB: binding });
    expect(first.status).toBe(200);
    const firstBody = (await first.json()) as {
      ok: boolean;
      receiptId: string;
      duplicate: boolean;
    };
    expect(firstBody).toMatchObject({
      ok: true,
      status: 'stored',
      delivered: false,
      duplicate: false,
    });

    const retry = await post(JSON.stringify(base), { DOCUMENT_REQUEST_DB: binding });
    expect(retry.status).toBe(202);
    const retryBody = (await retry.json()) as {
      ok: boolean;
      receiptId: string;
      duplicate: boolean;
    };
    expect(retryBody).toMatchObject({
      ok: true,
      status: 'stored',
      delivered: false,
      duplicate: true,
    });
    expect(retryBody.receiptId).toBe(firstBody.receiptId);
  });

  it('検査で落とす入力は 400（名前・メール・同意）', async () => {
    const { binding } = createMemoryD1Binding();
    const noName = await post(JSON.stringify({ ...base, name: '' }), {
      DOCUMENT_REQUEST_DB: binding,
    });
    expect(noName.status).toBe(400);
    expect(await noName.json()).toMatchObject({ error: 'name' });

    const badEmail = await post(JSON.stringify({ ...base, email: 123 }), {
      DOCUMENT_REQUEST_DB: binding,
    });
    expect(badEmail.status).toBe(400);
    expect(await badEmail.json()).toMatchObject({ error: 'email' });

    const noConsent = await post(JSON.stringify({ ...base, consent: false }), {
      DOCUMENT_REQUEST_DB: binding,
    });
    expect(noConsent.status).toBe(400);
    expect(await noConsent.json()).toMatchObject({ error: 'consent' });
  });
});
