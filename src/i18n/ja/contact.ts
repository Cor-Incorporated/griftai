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
    '人材紹介会社・SES企業・自社開発企業の方に、テスト導入（PoC）の範囲と費用を個別にご案内します。Grift CLIの使い方もご相談いただけます。',
  receptionNote:
    'AI受付を選ぶと、運営会社のCor.株式会社のサイトが開きます。初回のご相談に、候補者の氏名やソースコード、機密資料は不要です。',
  receptionCta: 'Cor.株式会社のAI受付へ',
  tellHeading: 'ご相談の際にお知らせいただきたいこと（分かる範囲で）',
  tell1: '会社の業種とご担当の仕事',
  tell2: '推薦・採用する職種や、月あたりのおおよその推薦件数',
  tell3: '今、推薦の理由をどうまとめているか',
  tell4: 'テスト導入の範囲や費用、CLIの使い方など、確認したいこと',
  companyLink: '運営会社の概要を見る',
};
