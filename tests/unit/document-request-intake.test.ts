import { afterEach, describe, expect, it } from 'vitest';
import {
  acceptDocumentRequest,
  resetDocumentRequestIntakeForTests,
  retryDocumentRequestNotification,
} from '../../src/lib/document-request/intake';
import { createFakeDocumentRequestNotify } from '../helpers/fakeDocumentRequestNotify';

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
});

describe('資料請求 intake（通知 relay 契約）', () => {
  it('初回受付で relay へ POST 1 回', async () => {
    const fake = createFakeDocumentRequestNotify();
    const res = await acceptDocumentRequest(base, { notify: fake.config });
    expect(res).toMatchObject({ ok: true, duplicate: false, notification: 'queued' });
    expect(fake.posts).toHaveLength(1);
    expect(fake.posts[0]?.receipt_id).toBe(res.ok ? res.receiptId : '');
  });

  it('同じ申込の再送では POST を増やさない', async () => {
    const fake = createFakeDocumentRequestNotify();
    await acceptDocumentRequest(base, { notify: fake.config });
    const retry = await acceptDocumentRequest(base, { notify: fake.config });
    expect(retry).toMatchObject({ ok: true, duplicate: true });
    expect(fake.posts).toHaveLength(1);
  });

  it('同じ申込の並行再送でも POST は 1 件', async () => {
    const fake = createFakeDocumentRequestNotify();
    await Promise.all([
      acceptDocumentRequest(base, { notify: fake.config }),
      acceptDocumentRequest({ ...base, email: 'taro@example.com' }, { notify: fake.config }),
    ]);
    expect(fake.posts).toHaveLength(1);
  });

  it('relay 障害でも stored を返し通知は pending（queued と言い切らない）', async () => {
    const fake = createFakeDocumentRequestNotify({ fail: true });
    const res = await acceptDocumentRequest(
      { ...base, formToken: TOKEN_B },
      { notify: fake.config }
    );
    expect(res).toMatchObject({ ok: true, duplicate: false, notification: 'pending' });
    expect(fake.posts).toHaveLength(0);
  });

  it('通知失敗後は retry で 1 件だけ POST できる', async () => {
    const failing = createFakeDocumentRequestNotify({ fail: true });
    const res = await acceptDocumentRequest(
      { ...base, formToken: TOKEN_B },
      { notify: failing.config }
    );
    expect(res.ok && res.notification).toBe('pending');

    const ok = createFakeDocumentRequestNotify();
    expect(
      await retryDocumentRequestNotification(res.ok ? res.receiptId : '', { notify: ok.config })
    ).toBe('queued');
    expect(ok.posts).toHaveLength(1);
    expect(
      await retryDocumentRequestNotification(res.ok ? res.receiptId : '', { notify: ok.config })
    ).toBe('already');
  });

  it('別トークン・同じメールは別受付になる', async () => {
    const fake = createFakeDocumentRequestNotify();
    const first = await acceptDocumentRequest(base, { notify: fake.config });
    const second = await acceptDocumentRequest(
      { ...base, formToken: TOKEN_B },
      { notify: fake.config }
    );
    expect(first.ok && second.ok && first.receiptId !== second.receiptId).toBe(true);
    expect(fake.posts).toHaveLength(2);
  });

  it('notify URL 未設定時は queued にしない', async () => {
    const res = await acceptDocumentRequest({ ...base, formToken: TOKEN_B }, { notify: null });
    expect(res).toMatchObject({ ok: true, notification: 'pending' });
  });
});
