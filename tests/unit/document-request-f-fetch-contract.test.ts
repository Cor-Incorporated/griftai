import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { startDocumentPdfFetch } from '../../src/lib/document-request/documentRequestPdfFetch';
import { DOCUMENT_REQUEST_PDF_HREF } from '../../src/config/document-request';

const formSource = readFileSync(
  resolve(__dirname, '../../src/components/common/DocumentRequestForm.astro'),
  'utf8'
);

describe('F 取得（クライアント契約）', () => {
  it('受付成功後に PDF 取得を開始する', () => {
    const anchor = {
      href: '',
      download: '',
      rel: '',
      click: vi.fn(),
      remove: vi.fn(),
      parentNode: null as Node | null,
    };
    const doc = {
      createElement: vi.fn(() => anchor),
      body: { appendChild: vi.fn() },
    } as unknown as Document;
    expect(startDocumentPdfFetch(DOCUMENT_REQUEST_PDF_HREF, doc)).toBe(true);
    expect(anchor.href).toBe(DOCUMENT_REQUEST_PDF_HREF);
    expect(anchor.click).toHaveBeenCalled();
  });

  it('受付 stored かつ delivered=false の分岐で beginPdfFetch を呼ぶ', () => {
    expect(formSource).toMatch(/beginPdfFetch\(\)/);
    expect(formSource).toMatch(/data\.delivered === false/);
    expect(formSource).toMatch(/data-pdf-href/);
  });
});
