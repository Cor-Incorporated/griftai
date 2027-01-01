/** /materials/ の文。英語は en/materials.ts。キーの形は型でそろえる。 */
export const materialsPage = {
  title: (format: string, pages: number): string =>
    `導入検討資料のダウンロード（${format}・${pages}ページ） - Grift`,
  description: (pages: number): string =>
    `エンジニアの推薦・採用でGriftを試す企業向けの資料です。記録から分かること、使う場面、テスト導入の進め方を${pages}ページにまとめています。`,
  breadcrumb: '導入検討資料',
  h1: '導入検討資料を受け取る',
  lead: '本人が共有した記録を、どこまで推薦文に書けるか。面談で何を聞くか。架空の開発例で紹介します。入力後、その場でPDFをダウンロードできます。',
  preview: '申し込みの前に出力例を見る',
  contentsHeading: '資料の内容',
  edition: (format: string, pages: number, size: string): string =>
    `${format}・${pages}ページ・${size}`,
};
