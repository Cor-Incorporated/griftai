import { describe, expect, it } from 'vitest';
import {
  buildDocumentRequestNotifyBody,
  postDocumentRequestNotification,
} from '../../src/lib/document-request/notify';

describe('資料請求 notify adapter', () => {
  it('JSON body とシークレットヘッダーを relay に送る', async () => {
    let capturedHeaders: Record<string, string> = {};
    const fetchImpl: typeof fetch = async (_url, init) => {
      const raw = init?.headers;
      if (raw instanceof Headers) {
        capturedHeaders = Object.fromEntries(raw.entries());
      } else if (Array.isArray(raw)) {
        capturedHeaders = Object.fromEntries(raw);
      } else {
        capturedHeaders = (raw as Record<string, string>) ?? {};
      }
      return new Response('{}', { status: 200 });
    };

    const body = buildDocumentRequestNotifyBody('R-test', {
      name: '太郎',
      email: 't@example.com',
      company: 'Cor',
      locale: 'ja',
      entryPath: '/contact/',
    });

    const result = await postDocumentRequestNotification(body, {
      url: 'https://notify.fake.test/grift',
      secret: 's3cr3t',
      fetchImpl,
    });

    expect(body.type).toBe('document_request');
    expect(capturedHeaders['x-document-request-notify-secret']).toBe('s3cr3t');
    expect(capturedHeaders['x-grift-idempotency-key']).toBe('R-test');
    expect(result.contract).toBe('none');
  });

  it('非 2xx は失敗として扱う', async () => {
    await expect(
      postDocumentRequestNotification(
        buildDocumentRequestNotifyBody('R-x', {
          name: 'x',
          email: 'x@example.com',
          company: '',
          locale: 'en',
          entryPath: '/',
        }),
        {
          url: 'https://notify.fake.test/grift',
          fetchImpl: async () => new Response('no', { status: 503 }),
        }
      )
    ).rejects.toThrow(/notify_http_503/);
  });
});
