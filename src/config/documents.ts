/**
 * ダウンロードできる資料の説明。PDF はフォームを受け付けたあとに、期限つきのリンクで渡す
 * （src/lib/document-request/link.ts。本体は非公開の R2 で、このリポジトリにも cor-jp.com にも置かない）。
 *
 * 版の日付は資料が説明する CLI の基準日。PDF の書き出し日時とは区別する。
 * 配布前に日英の PDF と下記の実測値を照合し、R2 の documents/<slug>/current.pdf と合わせて切り替える。
 *
 * legacyHref は、それまで直接ダウンロードできた URL。Qiita の記事（2026-08-24）など外からのリンクが
 * 切れないように、public/_redirects で資料請求のページへ転送する。
 */
export const griftCliDeck = {
  legacyHref: '/downloads/grift-cli-overview.pdf',
  title: 'Grift CLI 紹介資料',
  format: 'PDF',
  pages: 14,
  sizeLabel: '約6MB',
  preparedOn: '2026-12-29',
  note: '2026年12月29日時点（Grift CLI v1.1.2）',
  contents: [
    '本人の変更と、それ以外の記録の分け方',
    'テストの記録を使った推薦メモと面談の質問例',
    '無償のCLIと準備中の営業・採用向け画面',
    'テスト導入（PoC）の進め方とお問い合わせ',
  ],
} as const;

/**
 * 英語の資料（Grift Product Guide）。英語のページのフォームが渡す。
 */
export const griftCliDeckEn = {
  legacyHref: '/downloads/grift-product-guide-en.pdf',
  title: 'Grift Product Guide',
  format: 'PDF',
  pages: 14,
  sizeLabel: 'about 5 MB',
  preparedOn: '2026-12-29',
  note: 'Grift CLI v1.1.2 as of December 29, 2026.',
  contents: [
    'How Grift separates the developer’s changes from other activity',
    'A referral note and interview questions based on test changes',
    'The free CLI and the planned view for recruiters and sales teams',
    'How a test deployment (PoC) works, and how to contact us',
  ],
} as const;
