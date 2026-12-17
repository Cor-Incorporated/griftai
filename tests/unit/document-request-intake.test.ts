import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  acceptDocumentRequest,
  type DocumentRequestPayload,
} from '../../src/lib/document-request/intake';
import {
  createMemoryD1Binding,
  resetDocumentRequestIntakeForTests,
} from '../helpers/documentRequestSqlite';

// 読み込み時点で既定 DB を入れる（deps.db を省略した受付の検査も兼ねる）。
resetDocumentRequestIntakeForTests();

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

describe('資料請求 intake（同じ申込は同じ受付ID）', () => {
  it('初回受付で stored と受付IDを返す', async () => {
    const res = await acceptDocumentRequest(base);
    expect(res).toMatchObject({
      ok: true,
      status: 'stored',
      delivered: false,
      duplicate: false,
    });
    expect(res.ok && /^[R]-\d{8}-[0-9a-f]{4}$/.test(res.receiptId)).toBe(true);
  });

  it('同じ申込の再送では同じ受付IDを重複扱いで返す（行は増やさない）', async () => {
    const first = await acceptDocumentRequest(base);
    const retry = await acceptDocumentRequest(base);
    expect(retry).toMatchObject({ ok: true, status: 'stored', delivered: false, duplicate: true });
    expect(first.ok && retry.ok && retry.receiptId).toBe(first.ok ? first.receiptId : '');
  });

  it('同じ申込の並行再送でも受付は 1 件で、受付IDは同じ', async () => {
    const results = await Promise.all([
      acceptDocumentRequest(base),
      acceptDocumentRequest({ ...base, email: 'taro@example.com' }),
    ]);
    const receipts = results.map((r) => (r.ok ? r.receiptId : ''));
    expect(receipts[0]).toBe(receipts[1]);
    expect(results.filter((r) => r.ok && r.duplicate === false)).toHaveLength(1);
  });

  it('別トークン・同じ内容は別受付になる', async () => {
    const first = await acceptDocumentRequest(base);
    const second = await acceptDocumentRequest({ ...base, formToken: TOKEN_B });
    expect(first.ok && second.ok && first.receiptId !== second.receiptId).toBe(true);
    expect(second.ok && second.duplicate).toBe(false);
  });

  it('入力の検査: 名前・メール・同意・トークン・documentId', async () => {
    expect(await acceptDocumentRequest({ ...base, name: ' ' })).toMatchObject({
      ok: false,
      error: 'name',
    });
    expect(await acceptDocumentRequest({ ...base, email: 'not-an-email' })).toMatchObject({
      ok: false,
      error: 'email',
    });
    expect(await acceptDocumentRequest({ ...base, consent: false })).toMatchObject({
      ok: false,
      error: 'consent',
    });
    expect(await acceptDocumentRequest({ ...base, formToken: 'short' })).toMatchObject({
      ok: false,
      error: 'invalid',
    });
    expect(
      await acceptDocumentRequest({ ...base, documentId: 'grift-cli-overview-investor' })
    ).toMatchObject({ ok: false, error: 'invalid' });
  });

  it('ハニーポットは行を作らず、通常の受付と同じ見た目を返す', async () => {
    const res = await acceptDocumentRequest({ ...base, website: 'http://spam.example.com' });
    expect(res).toMatchObject({ ok: true, status: 'stored', delivered: false, duplicate: false });
    expect(res.ok && res.receiptId).toBe('');
    // 行が無い: 同じトークンで別内容の通常受付が初回扱いになる
    const next = await acceptDocumentRequest({ ...base, company: '別内容株式会社' });
    expect(next.ok && next.duplicate).toBe(false);
  });

  it('入口の pagePath はそのまま、入口以外は空で記録する（サーバ側の許可列表）', async () => {
    const { binding, db } = createMemoryD1Binding();
    const res = await acceptDocumentRequest({ ...base, pagePath: '/attacker/recorded/' }, { db });
    expect(res.ok && res.duplicate).toBe(false);
    const row = await binding
      .prepare('SELECT submission_json FROM document_request_intake')
      .bind()
      .first<{ submission_json: string }>();
    expect(JSON.parse(row?.submission_json ?? '{}')).toMatchObject({ entryPath: '' });

    const { binding: binding2, db: db2 } = createMemoryD1Binding();
    await acceptDocumentRequest({ ...base, pagePath: '/contact' }, { db: db2 });
    const row2 = await binding2
      .prepare('SELECT submission_json FROM document_request_intake')
      .bind()
      .first<{ submission_json: string }>();
    expect(JSON.parse(row2?.submission_json ?? '{}')).toMatchObject({ entryPath: '/contact/' });
  });

  it('受付IDが別申込と衝突したら作り直して受付する（重複と取り違えない）', async () => {
    const { binding, db } = createMemoryD1Binding();
    const seed = await acceptDocumentRequest({ ...base, formToken: 'e'.repeat(32) }, { db });
    expect(seed.ok).toBe(true);
    const seededRow = await binding
      .prepare('SELECT receipt_id FROM document_request_intake')
      .bind()
      .first<{ receipt_id: string }>();
    const seededReceipt = seededRow?.receipt_id ?? '';
    const hex = seededReceipt.split('-')[2] ?? '';
    const collide = new Uint8Array([parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2), 16)]);
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementationOnce((bytes) => {
      bytes.set(collide);
      return bytes;
    });
    try {
      const res = await acceptDocumentRequest({ ...base, formToken: 'f'.repeat(32) }, { db });
      expect(res).toMatchObject({ ok: true, status: 'stored', duplicate: false });
      expect(res.ok && res.receiptId).not.toBe(seededReceipt);
      const count = await binding
        .prepare('SELECT COUNT(*) AS n FROM document_request_intake')
        .bind()
        .first<{ n: number }>();
      expect(count?.n).toBe(2);
    } finally {
      spy.mockRestore();
    }
  });

  it('型が合わない入力は 500 にならず検査で落とす', async () => {
    const badEmail = { ...base, email: 123 } as unknown as DocumentRequestPayload;
    expect(await acceptDocumentRequest(badEmail)).toMatchObject({ ok: false, error: 'email' });
    const badToken = { ...base, formToken: 123 } as unknown as DocumentRequestPayload;
    expect(await acceptDocumentRequest(badToken)).toMatchObject({ ok: false, error: 'invalid' });
    const badWebsite = { ...base, website: 123 } as unknown as DocumentRequestPayload;
    const honey = await acceptDocumentRequest(badWebsite);
    expect(honey).toMatchObject({ ok: true, status: 'stored', delivered: false, duplicate: false });
    expect(honey.ok && honey.receiptId).toBe('');
  });
});
