/**
 * ダウンロードできる資料の説明。PDF はフォームを受け付けたあとに、期限つきのリンクで渡す
 * （src/lib/document-request/link.ts。本体は非公開の R2 で、このリポジトリにも cor-jp.com にも置かない）。
 *
 * 2026-12-28 に、14 ページの 2026年12月版（Grift CLI v1.1.1 の出力例。Canva の DAHdlFbOzLs を「PDF（標準）」で書き出したもの）へ差し替えた。
 * 差し替えるときは R2 の documents/<slug>/current.pdf に上書きし、pages・sizeLabel・preparedOn・note・
 * contents を新しい PDF の実の値に直す。実測値は pdfinfo で確かめた（14 ページ・15,826,479 byte・SHA-256 b223c286…。代表の写真を差し替えた版）。
 *
 * legacyHref は、それまで直接ダウンロードできた URL。Qiita の記事（2026-08-24）など外からのリンクが
 * 切れないように、public/_redirects で資料請求のページへ転送する。
 */
export const griftCliDeck = {
  legacyHref: '/downloads/grift-cli-overview.pdf',
  title: 'Grift CLI 紹介資料',
  format: 'PDF',
  pages: 14,
  sizeLabel: '約15MB',
  preparedOn: '2026-12-28',
  note: 'PDFは2026年12月28日時点の最新版（導入検討企業向け）です。',
  contents: [
    'git履歴から何を取り出し、何を出さないか',
    '使う場面と、推薦メモ・面談の質問の記入例',
    'いま使えるものと、準備中のもの',
    'テスト導入（PoC）の進め方とお問い合わせ',
  ],
} as const;

/**
 * 英語の資料（Grift Product Guide）。英語のページのフォームが渡す。
 * 実測値は pdfinfo で確かめた（14 ページ・14,539,187 byte・SHA-256 f960d0fa…。2026-12-28 の版。Canva の DAHebuDCB-I）。
 */
export const griftCliDeckEn = {
  legacyHref: '/downloads/grift-product-guide-en.pdf',
  title: 'Grift Product Guide',
  format: 'PDF',
  pages: 14,
  sizeLabel: 'about 14 MB',
  preparedOn: '2026-12-28',
  note: 'The PDF is the latest edition for companies considering Grift, as of December 28, 2026.',
  contents: [
    'What Grift extracts from git history, and what it does not',
    'Where it is used, with examples of a referral note and interview questions',
    'What is available now, and what is in preparation',
    'How a test deployment (PoC) works, and how to contact us',
  ],
} as const;
