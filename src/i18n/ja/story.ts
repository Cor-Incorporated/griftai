export const storyPage = {
  index: 'コラム一覧',
  tag: '推薦・採用',
  fiction: '登場する会社・人物・数値は架空です。',
  version: (version: string) =>
    `Griftの機能の説明は、公開中の正式版のGrift CLI v${version}に基づいています。`,
  author: 'この話を書いた人',
  background: 'この話の背景にある課題',
  problem: 'Griftが向き合う課題を見る',
  promises: 'Griftの3つの約束を見る',
  article: (platform: string) => `Griftの思想を${platform}で読む`,
  related: 'ほかの場面の話',
  more: '続きを読む',
  all: 'コラム一覧を見る',
  nextHeading: '自社の推薦業務で、確かめてみませんか。',
  nextLead:
    '紹介会社さま・SES企業さまのテスト導入（PoC）は、Cor.株式会社のAI受付で承っています。初回のご相談に候補者の氏名、ソースコード、機密資料、認証情報は不要です。',
  trial: 'テスト導入を相談する',
  github: 'GitHubでGrift CLIを見る',
};
