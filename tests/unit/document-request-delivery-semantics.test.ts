import { describe, expect, it } from 'vitest';
import type { DocumentRequestDatabase } from '../../src/lib/document-request/database';
import { createMemoryDocumentRequestDatabase } from '../../src/lib/document-request/database';
import {
  acceptDocumentRequest,
  resetDocumentRequestIntakeForTests,
  retryDocumentRequestNotification,
} from '../../src/lib/document-request/intake';
import { createFakeDocumentRequestNotify } from '../helpers/fakeDocumentRequestNotify';

const TOKEN = 'f'.repeat(32);

const base = {
  name: 'Ack太郎',
  email: 'ack@example.com',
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
      throw new Error('commit_failed_after_relay_ack');
    },
  };
}

describe('資料請求 relay（ack 後 commit 失敗）', () => {
  it('relay は 2xx でも DB が queued にできなければ pending のまま再送する（本番 relay の冪等は未検証）', async () => {
    resetDocumentRequestIntakeForTests();
    const inner = createMemoryDocumentRequestDatabase();
    const db = dbWithFailingQueuedCommit(inner);
    const relay = createFakeDocumentRequestNotify();

    const res = await acceptDocumentRequest(base, { db, notify: relay.config });
    expect(res.ok && res.notification).toBe('pending');
    expect(relay.posts).toHaveLength(1);

    const retry = await retryDocumentRequestNotification(res.ok ? res.receiptId : '', {
      db: inner,
      notify: relay.config,
    });
    expect(retry).toBe('queued');
    expect(relay.posts).toHaveLength(2);
    expect(await inner.getNotificationStatus(res.ok ? res.receiptId : '')).toBe('queued');
  });
});
