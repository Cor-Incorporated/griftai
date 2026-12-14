import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryD1Binding } from '../../src/lib/document-request/database';
import { runDocumentRequestNotifyRetry } from '../../functions/api/cron/document-request-notify-retry';
import {
  acceptDocumentRequest,
  getNotificationRetryStateForReceipt,
  resolveDocumentRequestNotificationAmbiguity,
  retryDocumentRequestNotification,
} from '../../src/lib/document-request/intake';
import { createFakeDocumentRequestNotify } from '../helpers/fakeDocumentRequestNotify';

const TOKEN = '1'.repeat(32);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('mock E2E（偽 sink のみ）', () => {
  it('POST 前に URL 未設定だけ cron が pre-wire pending を 1 件再送する', async () => {
    const { binding, db } = createMemoryD1Binding();
    const ok = createFakeDocumentRequestNotify();
    const base = {
      name: 'E2E',
      email: 'e2e@example.com',
      consent: true,
      locale: 'ja',
      formToken: TOKEN,
      pagePath: '/contact/',
      documentId: 'grift-cli-overview',
    };

    const res = await acceptDocumentRequest(base, { db, notify: null });
    expect(res.ok && res.notification).toBe('pending');
    const meta = await db.getNotificationDeliveryMeta(res.ok ? res.receiptId : '');
    expect(meta?.first_post_started_at).toBeNull();

    vi.stubGlobal('fetch', ok.config.fetchImpl!);
    const cron = await runDocumentRequestNotifyRetry({
      DOCUMENT_REQUEST_DB: binding,
      DOCUMENT_REQUEST_NOTIFY_URL: ok.config.url,
    });
    expect(cron).toMatchObject({ queued: 1, processed: 1 });
    expect(ok.posts).toHaveLength(1);
  });

  it('HTTP 5xx は wire 開始後 fail-closed・cron 再送しない', async () => {
    const { binding, db } = createMemoryD1Binding();
    const fail = createFakeDocumentRequestNotify({ fail: true });
    const ok = createFakeDocumentRequestNotify();
    const base = {
      name: 'E2E5xx',
      email: 'e2e5xx@example.com',
      consent: true,
      locale: 'ja',
      formToken: '2'.repeat(32),
      pagePath: '/contact/',
      documentId: 'grift-cli-overview',
    };

    const res = await acceptDocumentRequest(base, { db, notify: fail.config });
    expect(res.ok && res.notification).toBe('pending');
    expect(fail.posts).toHaveLength(1);
    expect(await db.getNotificationStatus(res.ok ? res.receiptId : '')).toBe('ambiguous');

    vi.stubGlobal('fetch', ok.config.fetchImpl!);
    const cron = await runDocumentRequestNotifyRetry({
      DOCUMENT_REQUEST_DB: binding,
      DOCUMENT_REQUEST_NOTIFY_URL: ok.config.url,
    });
    expect(cron).toMatchObject({ queued: 0, processed: 0 });
    expect(ok.posts).toHaveLength(0);
  });

  it('legacy ambiguous は cron 対象外・運用後のみ再送', async () => {
    const { binding, db: inner } = createMemoryD1Binding();
    const failingCommit = {
      ...inner,
      async markNotificationQueued(_id: string) {
        throw new Error('commit_failed_after_sink_ack');
      },
    };
    const sink = createFakeDocumentRequestNotify();
    const res = await acceptDocumentRequest(
      {
        name: 'Amb',
        email: 'amb@example.com',
        consent: true,
        locale: 'ja',
        formToken: '3'.repeat(32),
        pagePath: '/contact/',
        documentId: 'grift-cli-overview',
      },
      { db: failingCommit, notify: sink.config }
    );
    const receiptId = res.ok ? res.receiptId : '';
    expect(await inner.getNotificationStatus(receiptId)).toBe('ambiguous');
    expect(await getNotificationRetryStateForReceipt(receiptId, { db: inner })).toBe(
      'manual_resolution_legacy_ambiguous'
    );

    const cron = await runDocumentRequestNotifyRetry({
      DOCUMENT_REQUEST_DB: binding,
      DOCUMENT_REQUEST_NOTIFY_URL: sink.config.url,
    });
    expect(cron).toMatchObject({ queued: 0, processed: 0 });

    expect(
      await resolveDocumentRequestNotificationAmbiguity(receiptId, 'never_delivered', { db: inner })
    ).toBe('resolved');
    const ok = createFakeDocumentRequestNotify();
    const retry = await retryDocumentRequestNotification(receiptId, {
      db: inner,
      notify: ok.config,
    });
    expect(retry).toBe('queued');
    expect(ok.posts).toHaveLength(1);
  });
});
