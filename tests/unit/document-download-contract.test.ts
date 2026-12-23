import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('DocumentDownload 契約', () => {
  const readSource = (relativePath: string): string =>
    readFileSync(resolve(__dirname, '../..', relativePath), 'utf8');

  it('どの資料の案内にも、フォームを通さずに PDF を開くリンクを置かない', () => {
    for (const path of ['common/DocumentDownload', 'pages/MaterialsPage', 'pages/HomePage']) {
      const source = readSource(`src/components/${path}.astro`);
      expect(source, path).not.toMatch(/legacyHref|\.pdf\b(?!`)|\sdownload=/);
    }
    expect(readSource('src/components/common/DocumentDownload.astro')).toContain(
      'DocumentRequestForm'
    );
  });

  it('PDF を公開のファイルに置かない', () => {
    const files = readdirSync(resolve(__dirname, '../../public'), { recursive: true }).map(String);
    expect(files.filter((name) => /\.pdf$/i.test(name))).toEqual([]);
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
    // 案内先のアンカーはフォーム側に在る（タブ移動でフォーカスを受け取れる要素）
    const form = readSource('src/components/common/DocumentRequestForm.astro');
    expect(form).toContain('id="document-request"');
    expect(form).toMatch(/id="document-request"\s+tabindex="-1"/);
    expect(form).toMatch(/scroll-mt-24/);
    expect(form).toContain('action="/api/contact/document-request"');
  });
});
