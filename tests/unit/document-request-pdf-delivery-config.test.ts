import { describe, expect, it } from 'vitest';
import { griftCliDeck } from '../../src/config/documents';
import {
  DOCUMENT_REQUEST_STABLE_PDF_HREF,
  documentRequestApprovedLatestPdf,
} from '../../src/config/document-request-pdf-delivery';

describe('資料 PDF 配布設定', () => {
  it('安定直リンクは既存 public パスのみ', () => {
    expect(DOCUMENT_REQUEST_STABLE_PDF_HREF).toBe(griftCliDeck.href);
    expect(DOCUMENT_REQUEST_STABLE_PDF_HREF).toBe('/downloads/grift-cli-overview.pdf');
  });

  it('承認最新 vanity は未検証の間は空', () => {
    expect(documentRequestApprovedLatestPdf.driveFileId).toBe('');
    expect(documentRequestApprovedLatestPdf.vanityPath).toBe('');
  });
});
