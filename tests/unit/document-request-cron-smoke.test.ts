import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  onRequestPost,
  runDocumentRequestNotifyRetry,
} from '../../functions/api/cron/document-request-notify-retry';
import { createMemoryD1Binding } from '../../src/lib/document-request/database';
import {
  acceptDocumentRequest,
  resetDocumentRequestIntakeForTests,
} from '../../src/lib/document-request/intake';
import { createFakeDocumentRequestNotify } from '../helpers/fakeDocumentRequestNotify';

const CRON_SECRET = 'vitest-document-request-cron-fixture';
const TOKEN = 'e'.repeat(32);

const base = {
  name: 'Cron',
  email: 'cron@example.com',
  consent: true,
  locale: 'ja',
  formToken: TOKEN,
  pagePath: '/contact/',
  documentId: 'grift-cli-overview',
};

afterEach(() => {
  resetDocumentRequestIntakeForTests();
  vi.unstubAllGlobals();
});

describe('document-request cron smoke（認証付き・偽 relay）', () => {
  it('秘密なしは 401', async () => {
    const { binding } = createMemoryD1Binding();
    const res = await onRequestPost({
      request: new Request('https://griftai.test/api/cron/document-request-notify-retry', {
        method: 'POST',
      }),
      env: {
        DOCUMENT_REQUEST_DB: binding,
        DOCUMENT_REQUEST_CRON_SECRET: CRON_SECRET,
      },
    });
    expect(res.status).toBe(401);
  });

  it('Bearer 認証で pending を 1 件だけ relay POST', async () => {
    const { binding, db } = createMemoryD1Binding();
    const fail = createFakeDocumentRequestNotify({ fail: true });
    await acceptDocumentRequest(base, { db, notify: fail.config });
    expect(fail.posts).toHaveLength(0);

    const ok = createFakeDocumentRequestNotify();
    vi.stubGlobal('fetch', ok.config.fetchImpl!);
    const res = await onRequestPost({
      request: new Request('https://griftai.test/api/cron/document-request-notify-retry', {
        method: 'POST',
        headers: { authorization: `Bearer ${CRON_SECRET}` },
      }),
      env: {
        DOCUMENT_REQUEST_DB: binding,
        DOCUMENT_REQUEST_CRON_SECRET: CRON_SECRET,
        DOCUMENT_REQUEST_NOTIFY_URL: ok.config.url,
        DOCUMENT_REQUEST_NOTIFY_SECRET: ok.config.secret,
      },
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { queued: number; processed: number };
    expect(body.queued).toBe(1);
    expect(ok.posts).toHaveLength(1);

    const again = await runDocumentRequestNotifyRetry({
      DOCUMENT_REQUEST_DB: binding,
      DOCUMENT_REQUEST_CRON_SECRET: CRON_SECRET,
      DOCUMENT_REQUEST_NOTIFY_URL: ok.config.url,
    });
    expect(again.queued).toBe(0);
    expect(ok.posts).toHaveLength(1);
  });
});
