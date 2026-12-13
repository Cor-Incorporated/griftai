import { afterEach, describe, expect, it } from 'vitest';
import {
  acceptDocumentRequest,
  mockNotificationLedger,
  resetDocumentRequestIntakeForTests,
  retryMockNotification,
} from '../../src/lib/document-request/intake';

const TOKEN_A = 'a'.repeat(32);
const TOKEN_B = 'b'.repeat(32);

const base = {
  name: '山田太郎',
  email: 'taro@example.com',
  company: '株式会社テスト',
  consent: true,
  locale: 'ja',
  formToken: TOKEN_A,
  pagePath: '/contact/',
  documentId: 'grift-cli-overview',
};

afterEach(() => {
  resetDocumentRequestIntakeForTests();
  delete process.env.DOCUMENT_REQUEST_MOCK_NOTIFY_FAIL;
});

describe('資料請求 intake（模擬通知）', () => {
  it('初回受付で通知を 1 件 enqueue する', async () => {
    const res = await acceptDocumentRequest(base);
    expect(res).toMatchObject({ ok: true, duplicate: false, notification: 'queued' });
    expect(mockNotificationLedger.enqueued).toBe(1);
  });

  it('同じ申込の再送では通知を増やさない', async () => {
    await acceptDocumentRequest(base);
    const retry = await acceptDocumentRequest(base);
    expect(retry).toMatchObject({ ok: true, duplicate: true });
    expect(mockNotificationLedger.enqueued).toBe(1);
  });

  it('同じ申込の並行再送でも通知は 1 件', async () => {
    await Promise.all([
      acceptDocumentRequest(base),
      acceptDocumentRequest({ ...base, email: 'taro@example.com' }),
    ]);
    expect(mockNotificationLedger.enqueued).toBe(1);
  });

  it('通知障害でも stored を返し PDF 開始はクライアント側（通知は pending）', async () => {
    process.env.DOCUMENT_REQUEST_MOCK_NOTIFY_FAIL = '1';
    const res = await acceptDocumentRequest({ ...base, formToken: TOKEN_B });
    expect(res).toMatchObject({ ok: true, duplicate: false, notification: 'pending' });
    expect(mockNotificationLedger.enqueued).toBe(0);
  });

  it('通知失敗後は retryMockNotification で 1 件だけ再送できる', async () => {
    process.env.DOCUMENT_REQUEST_MOCK_NOTIFY_FAIL = '1';
    const res = await acceptDocumentRequest({ ...base, formToken: TOKEN_B });
    expect(res.ok && res.notification).toBe('pending');
    expect(retryMockNotification(res.ok ? res.receiptId : '')).toBe('queued');
    expect(mockNotificationLedger.enqueued).toBe(1);
    expect(retryMockNotification(res.ok ? res.receiptId : '')).toBe('missing');
  });

  it('別トークン・同じメールは別受付になる', async () => {
    const first = await acceptDocumentRequest(base);
    const second = await acceptDocumentRequest({ ...base, formToken: TOKEN_B });
    expect(first.ok && second.ok && first.receiptId !== second.receiptId).toBe(true);
    expect(mockNotificationLedger.enqueued).toBe(2);
  });
});