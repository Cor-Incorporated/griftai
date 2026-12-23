import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const formSource = readFileSync(
  resolve(__dirname, '../../src/components/common/DocumentRequestForm.astro'),
  'utf8'
);

describe('F 取得（クライアント契約）', () => {
  it('受付 stored かつ delivered=false の分岐で beginPdfFetch を呼ぶ', () => {
    expect(formSource).toMatch(/beginPdfFetch\(url\)/);
    expect(formSource).toMatch(/data\.delivered === false/);
    // 開くのは応答の期限つきの URL だけ。ページには PDF の URL を書かない
    expect(formSource).toContain("url.indexOf('/api/contact/document?t=') === 0");
    expect(formSource).not.toMatch(/pdfHref|data-pdf-href|\.pdf\b/);
  });
});
