import { describe, expect, it, vi, afterEach } from 'vitest';
import { DOCUMENT_REQUEST_IDEMPOTENT_RETRY_WINDOW_SEC } from '../../src/lib/document-request/notifyContract';
import type { DocumentRequestDatabase } from '../../src/lib/document-request/database';
import { createMemoryD1Binding } from '../../src/lib/document-request/database';
import { runDocumentRequestNotifyRetry } from '../../functions/api/cron/document-request-notify-retry';
import {
  acceptDocumentRequest,
  getNotificationRetryStateForReceipt,
  retryDocumentRequestNotification,
} from '../../src/lib/document-request/intake';
import { createFakeDocumentRequestNotify } from '../helpers/fakeDocumentRequestNotify';

const T0 = Date.parse('2026-12-14T06:00:00Z');

afterEach(() => {
  vi.unstubAllGlobals();
});

const base = {
  name: 'R5',
  email: 'r5@example.com',
  consent: true,
  locale: 'ja',
  pagePath: '/contact/',
  documentId: 'grift-cli-overview',
};

describe('R5 wire 安全（first_post_started_at）', () => {
  it('受理済みだが応答喪失: ambiguous・cron 対象外', async () => {
    const { binding, db } = createMemoryD1Binding();
    const lost = createFakeDocumentRequestNotify({ networkReject: true });
    const ok = createFakeDocumentRequestNotify();

    const res = await acceptDocumentRequest(
      { ...base, formToken: 'a'.repeat(32) },
      { db, notify: lost.config }
    );
    const receiptId = res.ok ? res.receiptId : '';
    expect(lost.posts).toHaveLength(0);
    expect(await db.getNotificationStatus(receiptId)).toBe('ambiguous');
    const meta = await db.getNotificationDeliveryMeta(receiptId);
    expect(meta?.first_post_started_at).toMatch(/^\d{4}-\d{2}-\d{2} /);
    expect(meta?.sink_contract).toBe('none');
    expect(await getNotificationRetryStateForReceipt(receiptId, { db })).toBe(
      'manual_resolution_legacy_ambiguous'
    );

    vi.stubGlobal('fetch', ok.config.fetchImpl!);
    const cron = await runDocumentRequestNotifyRetry({
      DOCUMENT_REQUEST_DB: binding,
      DOCUMENT_REQUEST_NOTIFY_URL: ok.config.url,
    });
    expect(cron).toMatchObject({ queued: 0, processed: 0 });
    expect(ok.posts).toHaveLength(0);
  });

  it('窓開始後の 5xx は期限切れ後も cron / manual retry で再 POST しない', async () => {
    const { binding, db } = createMemoryD1Binding();
    const fail = createFakeDocumentRequestNotify({ fail: true });
    const ok = createFakeDocumentRequestNotify();
    let clock = T0;
    const now = () => clock;

    const res = await acceptDocumentRequest(
      { ...base, formToken: 'b'.repeat(32), email: 'r5b@example.com' },
      { db, notify: fail.config, now }
    );
    const receiptId = res.ok ? res.receiptId : '';
    expect(fail.posts).toHaveLength(1);
    const started = (await db.getNotificationDeliveryMeta(receiptId))?.first_post_started_at;
    expect(started).toBe('2026-12-14 06:00:00');

    clock = T0 + (DOCUMENT_REQUEST_IDEMPOTENT_RETRY_WINDOW_SEC + 120) * 1000;
    expect(await getNotificationRetryStateForReceipt(receiptId, { db, now })).toBe(
      'manual_resolution_legacy_ambiguous'
    );

    vi.stubGlobal('fetch', ok.config.fetchImpl!);
    const cron = await runDocumentRequestNotifyRetry({
      DOCUMENT_REQUEST_DB: binding,
      DOCUMENT_REQUEST_NOTIFY_URL: ok.config.url,
    });
    expect(cron).toMatchObject({ queued: 0, processed: 0 });

    const manual = await retryDocumentRequestNotification(receiptId, {
      db,
      notify: ok.config,
      now,
    });
    expect(manual).toBe('already');
    expect(ok.posts).toHaveLength(0);
  });

  it('first_post_started_at の stamp 失敗時は wire POST しない', async () => {
    const inner = createMemoryD1Binding().db;
    const relay = createFakeDocumentRequestNotify();
    const db: DocumentRequestDatabase = {
      ...inner,
      async tryStampFirstPostStarted() {
        return false;
      },
    };

    const res = await acceptDocumentRequest(
      { ...base, formToken: 'c'.repeat(32), email: 'r5c@example.com' },
      { db, notify: relay.config }
    );
    const receiptId = res.ok ? res.receiptId : '';
    expect(relay.posts).toHaveLength(0);
    expect(await inner.getNotificationDeliveryMeta(receiptId)).toMatchObject({
      first_post_started_at: null,
      status: 'pending',
    });
  });
});
