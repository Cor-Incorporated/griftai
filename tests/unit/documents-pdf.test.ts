import { describe, expect, it } from 'vitest';
import { griftCliDeck } from '../../src/config/documents';

// 資料の本体（PDF）は非公開の R2 に置き、受付のあとに期限つきのリンクで渡す（src/lib/document-request/link.ts）。
// 14 ページの企業向け資料。基準日は表紙の記載。SHA-256 1593705d…
const productGuide = {
  bytes: 6334508,
  pages: 14,
  preparedOn: '2026-12-29',
} as const;

describe('griftCliDeck と、配布用 PDF', () => {
  it('legacyHref は、外部の記事がリンクしている URL のまま', () => {
    expect(griftCliDeck.legacyHref).toBe('/downloads/grift-cli-overview.pdf');
  });

  it('pages は、配布用 PDF のページ数と同じ', () => {
    expect(griftCliDeck.pages, `documents.ts の pages は ${griftCliDeck.pages}`).toBe(
      productGuide.pages
    );
  });

  it('sizeLabel は、配布用 PDF の大きさ（MB に丸めた値）と同じ', () => {
    const actual = `約${Math.round(productGuide.bytes / 1024 / 1024)}MB`;
    expect(
      griftCliDeck.sizeLabel,
      `documents.ts の sizeLabel は ${griftCliDeck.sizeLabel}、配布用 PDF の大きさは ${productGuide.bytes} byte（${actual}）`
    ).toBe(actual);
  });

  it('preparedOn は、配布用 PDF の基準日と同じ', () => {
    expect(griftCliDeck.note).toContain('2026年12月29日時点（Grift CLI v1.1.2）');
    expect(griftCliDeck.preparedOn).toBe(productGuide.preparedOn);
  });
});
