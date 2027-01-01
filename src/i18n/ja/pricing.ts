import { griftCli } from '@/config/site';
import { corCta } from '@/lib/cor-cta';

/** /pricing/ の文。英語は en/pricing.ts。キーの形は型でそろえる。 */
const contactUrl = corCta.griftTrial('grift-pricing');

// 旧プラン（Team Beta / Paid Trial / Estimate Audit）は 2026-10 に取り下げた。
// 正式版の価格は決まるまで載せない（金額を出すときは「予定」と分かる表現にする）。
const offerings = [
  {
    name: 'Grift CLI',
    status: `公開中 · v${griftCli.version}`,
    target: 'エンジニア本人・どなたでも',
    price: '無償',
    priceNote: 'MITライセンスのOSS',
    description: `Git履歴から確かめられる事実を取り出すコマンドラインツールです。${griftCli.dataHandling}`,
    features: [
      `${griftCli.installCommand} でインストールし、${griftCli.firstRunCommand} で試せます`,
      griftCli.releaseNote,
      griftCli.measurement,
      griftCli.verification,
      '指標の定義・検証結果・利用規範を公開',
    ],
    cta: 'GitHubでGrift CLIを見る',
    href: griftCli.github,
    primary: false,
  },
  {
    name: 'テスト導入（PoC）',
    status: '相談受付中',
    target: '人材紹介会社・SES企業・自社開発企業',
    price: '個別にご案内',
    priceNote: '対象・件数に応じて',
    description:
      '候補者本人が共有した記録をもとに、推薦の理由を根拠とともに伝える流れや、候補者がどんな仕事をしてきたかを確かめる流れを、実際の業務で試していただく取り組みです。',
    features: [
      'テストの範囲（対象の職種・件数・期間）を一緒に決めます',
      '営業・採用向けの読み解き画面は準備中です',
      '候補者の同意と共有の手順を含めて設計します',
      '費用は範囲が決まってから個別にお見積りします',
    ],
    cta: 'テスト導入を相談する',
    href: contactUrl,
    primary: true,
  },
];

const pricingFaqs = [
  {
    question: '料金はいくらですか？',
    answer:
      'Grift CLI は無償（MITライセンス）です。紹介会社さま・SES企業さま・自社開発企業さまのテスト導入（PoC）は、対象・件数に応じて個別にご案内しています。企業向けの正式版の価格は、決まってからこのページでお知らせします。',
  },
  {
    question: '企業向けの正式版はいつ提供されますか？',
    answer:
      'テスト導入の結果をふまえて、2027年の提供開始を目指しています。時期と価格が決まりしだいお知らせします。',
  },
  {
    question: '以前案内していた Team Beta・Paid Trial・Estimate Audit はどうなりましたか？',
    answer:
      '2026年10月に取り下げました。Griftは方針を変え、見積支援のWebアプリに代えて、git履歴から確かめられる事実を取り出すCLIと、紹介会社さま向けの推薦支援に取り組んでいます。以前のプランについてのお問い合わせも、AI受付でお受けします。',
  },
  {
    question: 'エンジニア本人に費用はかかりますか？',
    answer:
      'かかりません。Grift CLI は無償で使えます。収益は、テスト導入と正式版をご利用いただく紹介会社さま・SES企業さま・自社開発企業さまからいただく想定です。',
  },
];

const trialSteps = [
  {
    title: 'お問い合わせ',
    body: '推薦業務の流れと、いま困っていることをお聞かせください。',
  },
  {
    title: 'テストの範囲を決める',
    body: '対象の職種・件数・期間と、候補者の同意の取り方を一緒に決め、費用をご案内します。',
  },
  {
    title: '推薦業務で試す',
    body: '候補者本人が手元で実行した結果をもとに、推薦の理由を根拠とともに伝える流れを試します。',
  },
];

export const pricing = {
  offerings,
  pricingFaqs,
  trialSteps,
  title: '料金と提供状況 — Grift CLI は無償、テスト導入（PoC）は個別案内 | Grift',
  titleTag: '料金と提供状況｜Grift',
  ogTitle: 'Griftの料金と提供状況｜Grift',
  description:
    'Grift CLI は無償（MITライセンス）のOSSです。人材紹介会社・SES企業・自社開発企業さまのテスト導入（PoC）は、対象・件数に応じて個別にご案内しています。企業向けの正式版は2027年の提供開始を目指しています。',
  breadcrumb: '料金と提供状況',
  h1: 'Griftの料金と提供状況',
  subtitle:
    'Grift CLI は無償。紹介会社さま・SES企業さま・自社開発企業さまのテスト導入（PoC）は、対象・件数に応じて個別にご案内します。',
  summaryHeading: '料金と提供時期',
  upcoming: {
    status: '準備中',
    name: '営業・採用向けの読み解き画面',
    price: '価格未定',
    target: '2027年の提供開始が目標',
  },
  summaryNote:
    '企業向けの正式版を準備している間も、候補者が共有したCLIの記録を、推薦や面談でどう使うかご相談いただけます。',
  withdrawn:
    '以前ご案内していた Team Beta・Paid Trial・Estimate Audit は、2026年10月に取り下げました。',
  faqHeading: 'よくある質問',
  stepsKicker: 'テスト導入の進め方',
  stepsHeading: 'お問い合わせからテストまでの3ステップ',
  ctaHeading: '推薦業務で使えるか、自社でテストしてみませんか。',
  ctaLead:
    '推薦の流れをお聞かせいただければ、テストの範囲と費用を個別にご案内します。初回のご相談に候補者の氏名、ソースコード、機密資料、認証情報は不要です。',
  trialCta: 'テスト導入を相談する',
  githubCta: 'GitHubでGrift CLIを見る',
  faqCta: 'よくある質問を見る',
};
