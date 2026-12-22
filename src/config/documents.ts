/**
 * ダウンロードできる資料。問い合わせより心理的な負担の小さい
 * 「資料のダウンロード」をページの次の一歩にしている（代表の判断で、申し込みなしで直接ダウンロードする形）。
 *
 * PDF は 2026-12-23 に、13 ページの 2026年12月版（Grift CLI v1.0.2a2 の出力例）へ差し替えた。
 * 同じ URL・同じ file 名で差し替えたので、Qiita の記事（2026-08-24）など外からの link はそのまま使える。
 * 差し替えたら pages・sizeLabel・preparedOn・note・contents を、新しい PDF の実の値に直す。
 * 2026-12-14 から、PDF の本体はこのリポジトリに置かず、Cloudflare Pages の _redirects（302）で
 * cor-jp.com（Firebase Hosting）の公開 PDF（https://cor-jp.com/assets/grift-cli-overview.pdf）へ転送する。
 * 実測値は pdfinfo で確かめた（13 ページ・7,233,547 byte）。
 */
export const griftCliDeck = {
  href: '/downloads/grift-cli-overview.pdf',
  title: 'Grift CLI 紹介資料',
  format: 'PDF',
  pages: 13,
  sizeLabel: '約7MB',
  preparedOn: '2026-12-23',
  note: 'PDFは2026年12月23日時点の最新版（導入検討企業向け）です。',
  contents: [
    'git履歴から何を取り出し、何を出さないか',
    '使う場面と、推薦メモ・面談の質問の記入例',
    'いま使えるものと、準備中のもの',
    'テスト導入（PoC）の進め方とお問い合わせ',
  ],
} as const;

/**
 * 英語の資料（Grift Product Guide）。英語のページのフォームと直リンクが渡す。
 * 本体は cor-jp.com の公開 PDF（/assets/grift-product-guide-en.pdf）で、_redirects（302）で転送する。
 * 実測値は pdfinfo で確かめた（13 ページ・6,287,425 byte。2026-12-23 の版）。
 */
export const griftCliDeckEn = {
  href: '/downloads/grift-product-guide-en.pdf',
  title: 'Grift Product Guide',
  format: 'PDF',
  pages: 13,
  sizeLabel: 'about 6 MB',
  preparedOn: '2026-12-23',
  note: 'The PDF is the latest edition for companies considering Grift, as of December 23, 2026.',
  contents: [
    'What Grift extracts from git history, and what it does not',
    'Where it is used, with examples of a referral note and interview questions',
    'What is available now, and what is in preparation',
    'How a test deployment (PoC) works, and how to contact us',
  ],
} as const;
