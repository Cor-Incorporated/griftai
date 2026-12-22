import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { griftCliDeck } from '../../src/config/documents';

describe('DocumentDownload 契約', () => {
  const readSource = (relativePath: string): string =>
    readFileSync(resolve(__dirname, '../..', relativePath), 'utf8');

  it('旧 URL 直リンクは data-document-request を付けない', () => {
    const source = readSource('src/components/common/DocumentDownload.astro');
    expect(source).toContain('data-legacy-document-pdf');
    expect(source).toContain(griftCliDeck.href);
    const legacyAnchor = source.split('data-legacy-document-pdf')[1]?.split('</a>')[0] ?? '';
    expect(legacyAnchor).not.toContain('data-document-request');
    expect(source).toContain('DocumentRequestForm');
  });

  it('投資家版 PDF への言及を増やしていない（documents.ts は顧客向けのみ）', () => {
    const documents = readFileSync(resolve(__dirname, '../../src/config/documents.ts'), 'utf8');
    expect(documents).not.toMatch(/investor|投資家/);
  });

  it('ヒーローの資料ボタンは資料請求のページへ案内し、PDF に直行しない（#188 受入調査）', () => {
    const index = readSource('src/components/pages/HomePage.astro');
    expect(index).toContain("href={l('/materials/')}");
    expect(readSource('src/components/pages/MaterialsPage.astro')).toContain('DocumentRequestForm');
    // ヒーローには直接ダウンロード（download 属性・PDF href）のボタンを置かない
    expect(index).not.toMatch(/<a[^>]*download[^>]*href=/);
    expect(index).not.toContain(`href={griftCliDeck.href}`);
    // 案内先のアンカーはフォーム側に在る（タブ移動でフォーカスを受け取れる要素）
    const form = readSource('src/components/common/DocumentRequestForm.astro');
    expect(form).toContain('id="document-request"');
    expect(form).toMatch(/id="document-request"\s+tabindex="-1"/);
    expect(form).toMatch(/scroll-mt-24/);
    expect(form).toContain('action="/api/contact/document-request"');
  });
});
