import { describe, expect, it } from 'vitest';
import { DOCUMENT_REQUEST_PDF_HREF } from '../../src/config/document-request';
import { acceptDocumentRequest } from '../../src/lib/document-request/intake';
import { resetDocumentRequestIntakeForTests } from '../helpers/documentRequestSqlite';

const TOKEN = 'b'.repeat(32);

describe('資料請求: 通知不可でも受付と PDF 導線', () => {
  it('notify 未設定でも stored・receiptId・delivered=false（クライアント PDF）', async () => {
    resetDocumentRequestIntakeForTests();
    const res = await acceptDocumentRequest(
      {
        name: 'PDF太郎',
        email: 'pdf@example.com',
        consent: true,
        locale: 'ja',
        formToken: TOKEN,
        pagePath: '/contact/',
        documentId: 'grift-cli-overview',
      },
      { notify: null }
    );
    expect(res).toMatchObject({
      ok: true,
      status: 'stored',
      delivered: false,
      notification: 'pending',
    });
    expect(res.ok && res.receiptId.length).toBeGreaterThan(0);
    expect(DOCUMENT_REQUEST_PDF_HREF).toBe('/downloads/grift-cli-overview.pdf');
  });
});
