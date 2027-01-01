/** /contact/ の文。英語は en/contact.ts。キーの形は型でそろえる。 */
export const contactPage = {
  title: 'お問い合わせ - Grift',
  titleTag: undefined as string | undefined,
  phoneCta: (phone: string): string => `電話（${phone}）で相談する`,
  description:
    'Griftのテスト導入（PoC）やCLIの使い方について、運営会社のCor.株式会社がAI受付と電話でご相談を受け付けます。',
  breadcrumb: 'お問い合わせ',
  h1: 'Griftのテスト導入・CLIの相談',
  subtitle:
    '人材紹介や採用で、今どんな説明に困っていますか。対象の職種や件数を伺い、試す範囲と費用をご案内します。CLIの使い方もご相談いただけます。',
  receptionNote:
    'AI受付は運営会社のCor.株式会社のサイトで開きます。初回は候補者の氏名、ソースコード、機密資料は不要です。1営業日以内に内容を確認し、当社の支援基準に合うご相談を優先してご連絡します。',
  receptionCta: 'Cor.株式会社のAI受付へ',
  tellHeading: 'ご相談の際は、分かる範囲でお聞かせください',
  topics: [
    { label: 'お仕事', detail: '会社の業種と、ご自身が担当する業務' },
    { label: '職種と件数', detail: '推薦・採用する職種と、月あたりのおおよその推薦件数' },
    { label: '今の進め方', detail: '推薦の理由をどうまとめ、どこで説明に困っているか' },
    { label: '確認したいこと', detail: 'テスト導入の範囲や費用、CLIの使い方など' },
  ],
  companyLink: '運営会社の概要を見る',
};
