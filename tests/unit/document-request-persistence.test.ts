import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createFileDocumentRequestDatabase,
  resetDocumentRequestIntakeForTests,
} from '../helpers/documentRequestSqlite';
import { acceptDocumentRequest } from '../../src/lib/document-request/intake';

const TOKEN_A = 'c'.repeat(32);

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
  it('DB を開き直しても同じ申込は重複扱い（同じ受付ID）', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'grift-doc-req-'));
    const dbPath = join(tempDir, 'intake.sqlite');
    const first = createFileDocumentRequestDatabase(dbPath);
    const res1 = await acceptDocumentRequest(base, { db: first.db });
    expect(res1.ok && res1.duplicate).toBe(false);
    first.close();

    const second = createFileDocumentRequestDatabase(dbPath);
    const res2 = await acceptDocumentRequest(base, { db: second.db });
    expect(res2.ok && res2.duplicate).toBe(true);
    expect(res2.ok && res1.ok && res2.receiptId).toBe(res1.ok ? res1.receiptId : '');
    second.close();
  });

  it('開き直した DB では別トークンの受付が保存できる', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'grift-doc-req-'));
    const dbPath = join(tempDir, 'intake.sqlite');
    const first = createFileDocumentRequestDatabase(dbPath);
    await acceptDocumentRequest(base, { db: first.db });
    first.close();

    const second = createFileDocumentRequestDatabase(dbPath);
    const res = await acceptDocumentRequest(
      { ...base, formToken: 'd'.repeat(32) },
      { db: second.db }
    );
    expect(res.ok && res.duplicate).toBe(false);
    second.close();
  });
});
