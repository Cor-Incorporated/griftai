import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { griftCliDeck } from '../../src/config/documents';

describe('DocumentDownload 契約', () => {
  it('旧 URL 直リンクは data-document-request を付けない', () => {
    const source = readFileSync(
      resolve(__dirname, '../../src/components/common/DocumentDownload.astro'),
      'utf8'
    );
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
});
