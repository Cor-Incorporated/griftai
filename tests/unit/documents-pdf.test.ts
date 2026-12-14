import { describe, expect, it } from 'vitest';
import { griftCliDeck } from '../../src/config/documents';

// 資料の本体（PDF）は 2026-12-14 から public/downloads に置かず、Cloudflare Pages の
// _redirects（302）で cor-jp.com（Firebase Hosting）の公開 PDF へ転送する。
// このテストは、説明（documents.ts）が承認済み PDF の実測値からずれたら落ちるようにする。
// 実測値は 2026-12-14 に、転送先の元ファイル（cor-grift-host の public/assets/grift-cli-overview.pdf、
// 36,214,468 byte・SHA-256 96c6f851…）へ pdfinfo を実行して確かめた。
const approvedPdf = {
  bytes: 36214468,
  pages: 12,
  preparedOn: '2026-12-14',
} as const;

describe('griftCliDeck と、承認済み PDF', () => {
  it('href は、/downloads の PDF パスのまま（analytics と download 属性がこの形を前提）', () => {
    expect(griftCliDeck.href).toBe('/downloads/grift-cli-overview.pdf');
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
