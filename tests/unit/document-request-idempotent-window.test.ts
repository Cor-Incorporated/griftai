import { describe, expect, it } from 'vitest';
import { DOCUMENT_REQUEST_IDEMPOTENT_RETRY_WINDOW_SEC } from '../../src/lib/document-request/notifyContract';
import type { DocumentRequestDatabase } from '../../src/lib/document-request/database';
import { createMemoryDocumentRequestDatabase } from '../../src/lib/document-request/database';
import {
  acceptDocumentRequest,
  getNotificationRetryStateForReceipt,
  retryDocumentRequestNotification,
} from '../../src/lib/document-request/intake';
import { createFakeDocumentRequestNotify } from '../helpers/fakeDocumentRequestNotify';

const TOKEN = '9'.repeat(32);
const T0 = Date.parse('2026-12-14T00:00:00Z');

const base = {
  name: 'Window',
  email: 'win@example.com',
  consent: true,
  locale: 'ja',
  formToken: TOKEN,
  pagePath: '/contact/',
  documentId: 'grift-cli-overview',
};

function dbWithFailingQueuedCommit(inner: DocumentRequestDatabase): DocumentRequestDatabase {
  return {
    ...inner,
    async markNotificationQueued(_receiptId: string) {
      throw new Error('commit_failed_after_sink_ack');
    },
  };
}

describe('v1 idempotency 窓（first_post_started_at 固定）', () => {
  /**
   * failing-before（beaeb43 以前）: 各 retry の ambiguous で sink_ack_at を上書きし、
   * 窓がリセットされて 3 回目以降も POST できた。
   */
  it('retry 後も first_post_started_at を保持し、窓外では POST しない', async () => {
    const inner = createMemoryDocumentRequestDatabase();
    const db = dbWithFailingQueuedCommit(inner);
    const relay = createFakeDocumentRequestNotify({ contractV1: true });
    let clock = T0;
    const now = () => clock;

    const res = await acceptDocumentRequest({ ...base }, { db, notify: relay.config, now });
    const receiptId = res.ok ? res.receiptId : '';
    const meta0 = await inner.getNotificationDeliveryMeta(receiptId);
    expect(meta0?.first_post_started_at).toBe('2026-12-14 00:00:00');
    expect(meta0?.sink_ack_at).toBe('2026-12-14 00:00:00');
    expect(relay.posts).toHaveLength(1);

    clock = T0 + 30 * 60 * 1000;
    await retryDocumentRequestNotification(receiptId, { db, notify: relay.config, now });
    const meta1 = await inner.getNotificationDeliveryMeta(receiptId);
    expect(meta1?.first_post_started_at).toBe(meta0?.first_post_started_at);
    expect(meta1?.sink_ack_at).toBe(meta0?.sink_ack_at);
    expect(relay.posts).toHaveLength(2);

    clock = T0 + (DOCUMENT_REQUEST_IDEMPOTENT_RETRY_WINDOW_SEC + 60) * 1000;
    expect(await getNotificationRetryStateForReceipt(receiptId, { db: inner, now })).toBe(
      'manual_resolution_v1_window_expired'
    );
    const late = await retryDocumentRequestNotification(receiptId, {
      db,
      notify: relay.config,
      now,
    });
    expect(late).toBe('already');
    expect(relay.posts).toHaveLength(2);
  });
});
