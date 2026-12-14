import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createFileDocumentRequestDatabase } from '../../src/lib/document-request/database';
import {
  acceptDocumentRequest,
  resetDocumentRequestIntakeForTests,
  retryDocumentRequestNotification,
  retryPendingDocumentRequestNotifications,
} from '../../src/lib/document-request/intake';
import { createFakeDocumentRequestNotify } from '../helpers/fakeDocumentRequestNotify';

const TOKEN_A = 'c'.repeat(32);
const TOKEN_D = 'd'.repeat(32);

const base = {
  name: '永続太郎',
  email: 'persist@example.com',
  consent: true,
  locale: 'ja',
  formToken: TOKEN_A,
  pagePath: '/contact/',
  documentId: 'grift-cli-overview',
};

let tempDir: string | null = null;

afterEach(() => {
  resetDocumentRequestIntakeForTests();
  if (tempDir) {
    rmSync(tempDir, { recursive: true, force: true });
    tempDir = null;
  }
});

describe('資料請求 intake（D1/SQLite 永続化）', () => {
  it('DB を開き直しても同じ申込は重複扱い', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'grift-doc-req-'));
    const dbPath = join(tempDir, 'intake.sqlite');
    const fake = createFakeDocumentRequestNotify();
    const first = createFileDocumentRequestDatabase(dbPath);
    const res1 = await acceptDocumentRequest(base, { db: first.db, notify: fake.config });
    expect(res1.ok && res1.duplicate).toBe(false);
    first.close();

    const second = createFileDocumentRequestDatabase(dbPath);
    const res2 = await acceptDocumentRequest(base, { db: second.db, notify: fake.config });
    expect(res2.ok && res2.duplicate).toBe(true);
    expect(res2.ok && res1.ok && res2.receiptId).toBe(res1.receiptId);
    expect(fake.posts).toHaveLength(1);
    second.close();
  });

  it('通知失敗は DB 上 pending のまま残り、バッチ再送で 1 件だけ POST', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'grift-doc-req-'));
    const dbPath = join(tempDir, 'intake.sqlite');
    const { db, close } = createFileDocumentRequestDatabase(dbPath);
    const failing = createFakeDocumentRequestNotify({ fail: true });

    const res = await acceptDocumentRequest(
      { ...base, formToken: TOKEN_D },
      { db, notify: failing.config }
    );
    expect(res.ok && res.notification).toBe('pending');
    expect(failing.posts).toHaveLength(0);

    const ok = createFakeDocumentRequestNotify();
    const stats = await retryPendingDocumentRequestNotifications({ db, notify: ok.config });
    expect(stats).toEqual({ processed: 1, queued: 1, recoveredInflight: 0 });
    expect(ok.posts).toHaveLength(1);

    const again = await retryPendingDocumentRequestNotifications({ db, notify: ok.config });
    expect(again).toEqual({ processed: 0, queued: 0, recoveredInflight: 0 });
    expect(
      await retryDocumentRequestNotification(res.ok ? res.receiptId : '', { db, notify: ok.config })
    ).toBe('already');
    close();
  });

  it('pending 再送を並行起動しても relay POST は 1 件', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'grift-doc-req-'));
    const dbPath = join(tempDir, 'intake.sqlite');
    const { db, close } = createFileDocumentRequestDatabase(dbPath);
    const failing = createFakeDocumentRequestNotify({ fail: true });
    const res = await acceptDocumentRequest(
      { ...base, formToken: TOKEN_D },
      { db, notify: failing.config }
    );
    expect(res.ok).toBe(true);

    const slow = createFakeDocumentRequestNotify({ delayMs: 80 });
    const receiptId = res.ok ? res.receiptId : '';
    const results = await Promise.all([
      retryDocumentRequestNotification(receiptId, { db, notify: slow.config }),
      retryDocumentRequestNotification(receiptId, { db, notify: slow.config }),
    ]);
    expect(results.filter((r) => r === 'queued')).toHaveLength(1);
    expect(slow.posts).toHaveLength(1);
    close();
  });

  it('inflight のまま再起動した行は stale 回収後に再送できる', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'grift-doc-req-'));
    const dbPath = join(tempDir, 'intake.sqlite');
    const { db, close } = createFileDocumentRequestDatabase(dbPath);
    const failing = createFakeDocumentRequestNotify({ fail: true });
    const res = await acceptDocumentRequest(
      { ...base, formToken: TOKEN_D },
      { db, notify: failing.config }
    );
    expect(res.ok && res.receiptId).toBeTruthy();

    const sqlite = new DatabaseSync(dbPath);
    sqlite
      .prepare(
        `UPDATE document_request_notification
         SET last_error = 'inflight', updated_at = datetime('now', '-1 hour')
         WHERE receipt_id = ?`
      )
      .run(res.ok ? res.receiptId : '');

    const ok = createFakeDocumentRequestNotify();
    const stats = await retryPendingDocumentRequestNotifications(
      { db, notify: ok.config },
      { inflightStaleSec: 60 }
    );
    expect(stats.recoveredInflight).toBe(1);
    expect(stats.queued).toBe(1);
    expect(ok.posts).toHaveLength(1);
    sqlite.close();
    close();
  });
});
