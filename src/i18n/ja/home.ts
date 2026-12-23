import { griftCli } from '@/config/site';
import { corCta } from '@/lib/cor-cta';

interface PricingCard {
  name: string;
  price: string;
  description: string;
  href: string | null;
  cta: string | null;
}

interface OutputRow {
  label: string;
  value: string;
  strong?: boolean;
  nowrap?: boolean;
}

/** トップ（/）の文。英語は en/home.ts。キーの形は型でそろえる。 */
const audiences = [
  {
    id: 'for-sales',
    label: '人材紹介会社・SESの営業の方へ',
    title: '推薦の理由を伝える',
    body: '案件で求められる仕事と、本人が担った範囲を並べます。企業に伝えることと、本人に聞くことを分けて整理できます。',
    linkLabel: '推薦の理由を聞き返された営業の話を読む →',
    story: '/column/story-recommendation-reason/',
  },
  {
    id: 'for-hiring',
    label: '自社開発企業の採用担当・内製化を進める企業の推進担当の方へ',
    title: '面談の準備をする',
    body: '保守やテストの記録を見ながら、入社後に任せたい仕事について本人と話せます。',
    linkLabel: '面接で何を聞くか迷った採用担当の話を読む →',
    story: '/column/story-inhouse-hiring-interview/',
  },
  {
    id: 'for-engineers',
    label: 'エンジニアの方へ',
    title: '経歴書に仕事の記録を添える',
    body: '自分の仕事を手元で確かめます。どの記録を共有するかは、ご自身で決められます。',
    linkLabel: '経歴書に仕事の仕方を書き足した話を読む →',
    story: '/column/story-java-5-years/',
  },
];

const flowSteps = [
  { title: '手元で計測', body: '候補者本人が自分のPCでGrift CLIを実行します。' },
  { title: '記録を共有', body: 'どの記録を共有するかは本人が選びます。' },
  { title: '案件と照合', body: '営業担当が案件の条件と本人の仕事を並べます。' },
  { title: '面談で確認', body: '背景や判断の理由を本人に聞きます。' },
  { title: '根拠を添えて推薦', body: '確かめたことを推薦の理由として企業に伝えます。' },
];

const faqPreview = [
  {
    q: '点数や順位は出ますか？',
    a: '出しません。本人と話すための材料を示します。数値だけで合否を決める使い方は、利用規範で禁止しています。',
  },
  { q: 'どの情報が外に出ますか？', a: griftCli.dataHandling },
  { q: '何を検算できますか？', a: griftCli.verification },
];

const pricingCards: PricingCard[] = [
  {
    name: 'Grift CLI',
    price: '無償（MITライセンス）',
    description: griftCli.alphaNote,
    href: griftCli.github,
    cta: 'GitHubでGrift CLIを見る',
  },
  {
    name: 'テスト導入（PoC）',
    price: '個別にご案内',
    description:
      '人材紹介会社、SES企業、自社開発企業からご相談を受け付けています。対象と件数を伺い、範囲と費用をご案内します。',
    href: corCta.griftTrial('grift-lp-pricing-trial'),
    cta: 'テスト導入を相談する',
  },
  {
    name: '企業向けの正式版',
    price: '準備中',
    description:
      'テスト導入の結果を踏まえ、2027年の提供開始を目指しています。価格は決まっていません。',
    href: null,
    cta: null,
  },
];

// CLI の README にある架空の履歴。要約の棒と明細表で同じ件数を使う。
const areas = [
  { label: 'サーバー側', detailLabel: 'サーバー側の処理', count: 28, total: 51 },
  { label: 'テスト', detailLabel: 'テスト', count: 23, total: 23 },
  { label: '文書', detailLabel: '文書', count: 7, total: 7 },
];
const total = areas.reduce((sum, area) => sum + area.total, 0);
const viewpoint = '長期保守の中で優先していた品質維持・リファクタリングの方針';
// 行の項目名と値は、v1.0.2a2 の grift me の「プロジェクトごとの関わり方（縦軸）」の表と同じ。
const outputExample: OutputRow[] = [
  { label: 'プロジェクト', value: 'my-app', strong: true },
  { label: '主な言語', value: 'py' },
  {
    label: '本人変更 / 全体',
    value: `${areas.reduce((sum, area) => sum + area.count, 0)} / ${total}`,
    nowrap: true,
  },
  {
    label: '担った領域（本人 / 全体）',
    value: areas.map((area) => `${area.detailLabel} ${area.count} / ${area.total}`).join('・'),
  },
  { label: '期間', value: '2024-01〜2025-11', nowrap: true },
  { label: 'テスト併修（同一コミット）', value: '0%（0/28 件）', nowrap: true },
  { label: '単独テスト変更', value: '23 件', nowrap: true },
  { label: '変更粒度（行数/ファイル数 中央値）', value: '18.0 行（IQR 12.0） / 2.0 件' },
  { label: '履歴構造（取り込み方）', value: '履歴が一直線' },
];
// 同じ出力の「見られる傾向」と「推定される特性（仮説）」から 1 つずつ。
const factSheets = [
  {
    title: '[複合観測] 長期・定期的な継続保守',
    rows: [
      [
        '根拠',
        '2024-01〜2025-11 の 23 か月のうち 23 か月（100%）で変更、変更 58 件 / 対象期間: 2024-01-05〜2025-11-06 / 直近1年（2024-11-13〜2025-11-12）: 31/58 件（53%）',
      ],
      ['統計確度', '低（n=58, n<100）'],
      ['判定条件', '変更 ≥ 20 件、期間 ≥ 12 か月、活動月比率 ≥ 50%'],
      ['確認観点', viewpoint],
    ],
  },
  {
    title:
      '[単一観測] 同一コミットでのテスト更新が低比率（比率 ≤ 5%：テスト分離更新または別手段での検証）',
    rows: [
      ['根拠', '同一コミットでのテスト更新 0/28 件（0%） / 単独テスト変更 23 件'],
      ['統計確度', '低（n=28, n<100）'],
      ['判定条件', '本番コード変更に対する同一コミットでのテスト更新比率 ≤ 5%（本番変更 ≥ 20 件）'],
      [
        '確認観点',
        '別コミットでのテスト追加有無、または自動テスト以外の検証手段（手動 QA・型検査・監視等）',
      ],
    ],
  },
];

export const home = {
  audiences,
  /** 「ほかの物語」の行。物語の無い言語では空にする */
  otherStories: [
    { href: '/column/story-ai-activity/', label: 'AIでコミット数を増やしたら' },
    { href: '/column/story-score-cutoff/', label: '点数だけで選んだら' },
  ],
  otherStoriesLabel: 'こんな場面でも',
  flowSteps,
  faqPreview,
  pricingCards,
  areas,
  total,
  viewpoint,
  outputExample,
  factSheets,
  deckCta: (format: string, pages: number): string =>
    `資料をダウンロード（${format}・${pages}ページ）`,
  title: 'Grift｜git履歴から確かめられる事実を取り出すOSS',
  titleTag: 'Grift｜git履歴から推薦・採用の根拠を確かめる',
  ogTitle: 'git履歴から推薦・採用の根拠を確かめる｜Grift',
  kicker: '人材紹介会社・SESの営業や自社の採用担当の方へ',
  h1: 'gitの変更履歴から、推薦・採用の根拠を確かめる',
  lead: '経歴書に、推薦する理由を添えたい。候補者本人が共有した記録から、変えた箇所やテストの付け方を確かめ、面談で聞くことを整理できます。',
  leadLink: '出力の読み方を見る',
  cliPrice: '無償',
  cliPriceNote: '本人が手元で実行',
  trialName: 'テスト導入（PoC）',
  trialPrice: '個別にご案内',
  trialPriceNote: '営業向け画面は準備中',
  trialCta: 'テスト導入を相談する',
  receptionNote: 'ご相談はCor.株式会社のAI受付で承ります。',
  githubCta: 'GitHubでGrift CLIを見る（エンジニアの方）',
  viewpointNote:
    'レポートに、面談で確認したいことが「確認観点」として並びます。本人が名乗ったIDに同意の記録がある場合に限ります。',
  cliDetailSummary: 'grift me の実行結果とコマンドを見る',
  cliFigureLabel: 'Grift CLI の使い方の例',
  cmdInstall: '# インストール（alpha の版を指定）',
  cmdFirst: '# 自分の記録を1枚にまとめる（メールと件数を確かめて yes と入力）',
  cmdMulti: '# 複数のリポジトリをまとめて振り返る',
  cmdSave: '# 渡すために保存する',
  cmdAnon: '# リポジトリ名や作者名を伏せて保存する',
  cmdVerify:
    '# 受け取った側は、同じリポジトリで再計算して検算する（VERIFIED と出れば、数字が計算し直した値と一致）',
  outputLabel: 'grift me の実行結果',
  outputHeading: 'サンプルリポジトリで grift me を実行した結果',
  outputIntro: '傾向は文章で言い切らず、根拠・統計確度・判定条件・確認観点で示します。',
  outputTableLabel: 'grift me の実行結果の表',
  outputReading:
    '「テスト併修（同一コミット）」は、本番のコードを変えた28件のうち、同じコミットでテストも変えた件数です。0%でも、テストを書いていないとは限りません。この例では「単独テスト変更」が23件あり、テストは別のコミットで変えています。「変更粒度」は変更1件の大きさで、IQR（四分位範囲）は真ん中の半分の散らばりです。',
  outputCaptionBefore: 'コマンドの詳細は',
  outputCaptionAfter: 'をご覧ください。',
  scenariosHeading: 'どんな場面で使うのか',
  scenariosWho1: 'Griftを使うのは、営業や採用担当の方、',
  scenariosWho2: '内製化を進める企業の推進担当の方、',
  scenariosWho3: 'エンジニア本人です。',
  scenariosNavLabel: '立場別の使い方',
  statusHeading: '今使える機能と準備中の機能',
  statusNow: '提供中',
  statusNowBody: 'エンジニアが手元の履歴から数値を取り出すツールです。計測に生成AIは使いません。',
  statusNowLink: '各指標の数え方と限界を見る →',
  statusNowGithub: '→ GitHubでGrift CLIを見る',
  statusNext: '準備中',
  statusNextName: '営業向けの画面',
  statusNextBody:
    '営業や人事の方が記録を読み解き、案件で求められる経験と照らし合わせるための画面を準備しています。',
  statusNextLink: 'テスト導入の対象と費用を見る →',
  statusNextContact: 'Cor.のAI受付で相談する →',
  whoTerm: '誰が使うか',
  whoBody:
    '人材紹介会社・SESの営業、自社開発企業の採用担当、内製化を進める企業の推進担当、エンジニア本人です。',
  whoPhrase: '内製化を進める企業の推進担当',
  valueNote:
    'Cor.の価値観のひとつは「事実を間に置く」です。Griftでは、本人と話すきっかけになる記録を示します。',
  compareHeading: '経歴書と一緒に見るとき',
  compareBody:
    '会議での判断や、記録に残らなかった仕事は分かりません。観測できない項目をゼロ点として扱いません。',
  compareResume: '経歴書',
  compareResumeBody: '担当した役割と背景を読みます。',
  compareTest: '実技テスト',
  compareTestBody: '課題への取り組み方を見ます。',
  compareGriftBody: '日々の変更と保守の記録をたどります。',
  flowHeading: '記録を推薦につなげるまで',
  proofHeadingBefore: '公開リポジトリ',
  proofHeadingAfter: '件で確かめたこと',
  proofFailuresBefore: '処理に失敗したものは',
  proofFailuresAfter:
    '件でした。テスト併修率では、検証の文化がある群とAIを多く使った群との差が、事前に決めた基準に届きませんでした。',
  proofNote: '社内での測定です。数値の検算で、記録のない仕事や本人の能力までは確認できません。',
  proofSummary: '測定条件と結果を見る',
  proofLink: '検証の記録をGitHubで読む →',
  normsLink: '利用規範を読む',
  metricsLink: '指標の読み方を確認する',
  promisesHeading: 'Griftの3つの約束',
  promise1: '点数を付けません。',
  promise1Body: '本人に聞くことを具体的にします。',
  promise2: '数値を検算できます。',
  promise2Body: '入力範囲とコミット、CLIの版、計測の定義と設定をそろえます。',
  promise3: '共有は本人が決めます。',
  promise3Body:
    '通常の計測で、当社に記録を自動送信することはありません。名前を伏せたり、項目を絞ったりして渡せます。',
  pricingHeading: '料金と提供状況',
  pricingLink: '料金とテスト導入の進め方を見る →',
  pypiLink: 'PyPIで配布版を見る →',
  faqHeading: 'よくある質問',
  faqLink: 'FAQをすべて見る',
  ctaHeading: '推薦で困っていることを相談する',
  ctaBody:
    '運営会社のCor.株式会社がAI受付で承ります。最初のご相談に、候補者の個人情報や実際のコード、機密資料、認証情報は不要です。',
  ctaContactLink: '相談前のご案内',
  asOf: '掲載情報の基準日',
  howtoName: 'Griftを使って、根拠とともにエンジニアを推薦する手順',
  howtoDescription:
    '候補者本人がGrift CLIを手元で実行し、検算できる事実を共有してから、営業が根拠を添えて推薦するまでの5ステップ。',
};
