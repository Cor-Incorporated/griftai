import { describe, expect, it } from 'vitest';
import type { DocumentRequestDatabase } from '../../src/lib/document-request/database';
import { createMemoryDocumentRequestDatabase } from '../../src/lib/document-request/database';
import {
  acceptDocumentRequest,
  resetDocumentRequestIntakeForTests,
  resolveDocumentRequestNotificationAmbiguity,
  retryDocumentRequestNotification,
} from '../../src/lib/document-request/intake';
import { createFakeDocumentRequestNotify } from '../helpers/fakeDocumentRequestNotify';

const TOKEN_LEGACY = 'f'.repeat(32);
const TOKEN_V1 = '0'.repeat(32);

const base = {
  name: 'Ack太郎',
  email: 'ack@example.com',
  consent: true,
  locale: 'ja',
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

describe('資料請求 sink 配信意味論', () => {
  it('legacy sink: 2xx 後のローカル commit 失敗は ambiguous・自動再 POST しない', async () => {
    resetDocumentRequestIntakeForTests();
    const inner = createMemoryDocumentRequestDatabase();
    const db = dbWithFailingQueuedCommit(inner);
    const relay = createFakeDocumentRequestNotify();

    const res = await acceptDocumentRequest(
      { ...base, formToken: TOKEN_LEGACY },
      { db, notify: relay.config }
    );
    expect(res.ok && res.notification).toBe('pending');
    expect(await inner.getNotificationStatus(res.ok ? res.receiptId : '')).toBe('ambiguous');
    expect(relay.posts).toHaveLength(1);

    const retry = await retryDocumentRequestNotification(res.ok ? res.receiptId : '', {
      db: inner,
      notify: relay.config,
    });
    expect(retry).toBe('already');
    expect(relay.posts).toHaveLength(1);
  });

  it('v1 idempotent sink: ambiguous でも安全窓内は再 POST 可（mock は duplicate を返すだけ・本番 sink の保証ではない）', async () => {
    resetDocumentRequestIntakeForTests();
    const inner = createMemoryDocumentRequestDatabase();
    const db = dbWithFailingQueuedCommit(inner);
    const relay = createFakeDocumentRequestNotify({ contractV1: true });

    const res = await acceptDocumentRequest(
      { ...base, formToken: TOKEN_V1 },
      { db, notify: relay.config }
    );
    expect(await inner.getNotificationDeliveryMeta(res.ok ? res.receiptId : '')).toMatchObject({
      status: 'ambiguous',
      sink_contract: 'v1',
    });
    expect(relay.posts).toHaveLength(1);

    const retry = await retryDocumentRequestNotification(res.ok ? res.receiptId : '', {
      db: inner,
      notify: relay.config,
    });
    expect(retry).toBe('queued');
    expect(relay.posts).toHaveLength(2);
    expect(await inner.getNotificationStatus(res.ok ? res.receiptId : '')).toBe('queued');
  });

  it('運用解消: sink_confirmed で queued にでき、never_delivered で pending に戻る', async () => {
    resetDocumentRequestIntakeForTests();
    const inner = createMemoryDocumentRequestDatabase();
    const db = dbWithFailingQueuedCommit(inner);
    const relay = createFakeDocumentRequestNotify();
    const res = await acceptDocumentRequest(
      { ...base, formToken: TOKEN_LEGACY },
      { db, notify: relay.config }
    );
    const receiptId = res.ok ? res.receiptId : '';
    expect(
      await resolveDocumentRequestNotificationAmbiguity(receiptId, 'sink_confirmed', { db: inner })
    ).toBe('resolved');
    expect(await inner.getNotificationStatus(receiptId)).toBe('queued');

    const inner2 = createMemoryDocumentRequestDatabase();
    const db2 = dbWithFailingQueuedCommit(inner2);
    const res2 = await acceptDocumentRequest(
      { ...base, formToken: 'e'.repeat(32), email: 'op@example.com' },
      { db: db2, notify: relay.config }
    );
    const receiptId2 = res2.ok ? res2.receiptId : '';
    expect(
      await resolveDocumentRequestNotificationAmbiguity(receiptId2, 'never_delivered', {
        db: inner2,
      })
    ).toBe('resolved');
    expect(await inner2.getNotificationStatus(receiptId2)).toBe('pending');
    const okRelay = createFakeDocumentRequestNotify();
    await retryDocumentRequestNotification(receiptId2, { db: inner2, notify: okRelay.config });
    expect(await inner2.getNotificationStatus(receiptId2)).toBe('queued');
  });
});
