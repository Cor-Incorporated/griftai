import { describe, expect, it } from 'vitest';
import { griftCliDeck } from '../../src/config/documents';

// 資料の本体（PDF）は非公開の R2 に置き、受付のあとに期限つきのリンクで渡す（src/lib/document-request/link.ts）。
// このテストは、説明（documents.ts）が承認済み PDF の実測値からずれたら落ちるようにする。
// 実測値は 2026-12-27 に、Canva から書き出した元ファイル（
// 15,540,529 byte・SHA-256 287cdb15…）へ pdfinfo を実行して確かめた。
const approvedPdf = {
  bytes: 15540529,
  pages: 14,
  preparedOn: '2026-12-27',
} as const;

describe('griftCliDeck と、承認済み PDF', () => {
  it('legacyHref は、外部の記事がリンクしている URL のまま', () => {
    expect(griftCliDeck.legacyHref).toBe('/downloads/grift-cli-overview.pdf');
  });

  it('pages は、承認済み PDF のページ数と同じ', () => {
    expect(griftCliDeck.pages, `documents.ts の pages は ${griftCliDeck.pages}`).toBe(
      approvedPdf.pages
    );
  });

  it('sizeLabel は、承認済み PDF の大きさ（MB に丸めた値）と同じ', () => {
    const actual = `約${Math.round(approvedPdf.bytes / 1024 / 1024)}MB`;
    expect(
      griftCliDeck.sizeLabel,
      `documents.ts の sizeLabel は ${griftCliDeck.sizeLabel}、承認済み PDF の大きさは ${approvedPdf.bytes} byte（${actual}）`
    ).toBe(actual);
  });

  it('preparedOn は、承認済み PDF の作成日（pdfinfo の CreationDate）と同じ', () => {
    expect(griftCliDeck.preparedOn).toBe(approvedPdf.preparedOn);
  });
});
