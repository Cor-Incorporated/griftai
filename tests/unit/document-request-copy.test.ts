import { describe, expect, it } from 'vitest';
import { griftCliDeck } from '../../src/config/documents';
import { documentDownloadLead } from '../../src/config/document-download-copy';
import { DOCUMENT_REQUEST_COPY } from '../../src/config/document-request-copy';

describe('資料請求の日英表示', () => {
  it('ja/en で同じキー集合を持つ', () => {
    expect(Object.keys(DOCUMENT_REQUEST_COPY.ja).sort()).toEqual(
      Object.keys(DOCUMENT_REQUEST_COPY.en).sort()
    );
  });

  it('顧客向けリードに実 PDF のページ数を載せる', () => {
    expect(documentDownloadLead('ja', griftCliDeck.pages)).toContain(String(griftCliDeck.pages));
    expect(documentDownloadLead('en', griftCliDeck.pages)).toContain(String(griftCliDeck.pages));
    expect(documentDownloadLead('ja', griftCliDeck.pages)).not.toContain('20ページ');
  });
});
