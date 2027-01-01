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
    title: '「保守の経験あり」をどう伝えるか',
    body: '既存ファイルを直した記録を本人と見ます。どの機能を任されていたかを聞き、推薦の理由に添えます。',
    linkLabel: '推薦の理由を聞き返された営業の話を読む →',
    story: '/column/story-recommendation-reason/',
  },
  {
    id: 'for-hiring',
    label: '自社開発企業の採用担当・内製化を進める企業の推進担当の方へ',
    title: '入社後の仕事に合わせて聞く',
    body: 'テストの整備を任せたいときは、テストを追加した記録を見ます。どんな不具合を防ぎたかったのかを聞きます。',
    linkLabel: '面接で何を聞くか迷った採用担当の話を読む →',
    story: '/column/story-inhouse-hiring-interview/',
  },
  {
    id: 'for-engineers',
    label: 'エンジニアの方へ',
    title: '「Java経験5年」に何を添えるか',
    body: '自分で公開できる仕事を選び、変更の記録を添えます。設計の判断やレビューでの役割は、自分の言葉で補います。',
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
    description: griftCli.releaseNote,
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
    name: '営業・採用向けの画面',
    price: '準備中',
    description:
      'テスト導入の結果を踏まえ、2027年の提供開始を目指しています。価格は決まっていません。',
    href: null,
    cta: null,
  },
];

// 架空のリポジトリ my-app で v1.1.2 の grift me を実行した結果（tests/fixtures/grift-me-sample/me.md.txt）。
// 値と見出しは実物の行の写し。合っているかは tests/unit/cli-output-label.test.ts が実物と照らす。
// 要約の棒は、本人の変更 58 件の内訳（サーバー側の処理 28・テストだけの変更 23・文書 7）。
const areas = [
  { label: 'サーバー側', count: 28 },
  { label: 'テスト', count: 23 },
  { label: '文書', count: 7 },
];
/** 集計内訳の「検出」の件数。merge・生成物・重複した差分などを除く前の数 */
const total = 60;
const viewpoint = '長期保守の中で優先していた品質維持・リファクタリングの方針';
const outputFunnel =
  '集計内訳: 検出 60 commit → 本人実変更 58 件（除外: merge 1 件 / ファイル変更なし等 1 件）';
const outputSummaryHeading = '1. 開発実績・スタイルの要約';
const outputSummary: OutputRow[] = [
  { label: '主な言語・作業領域', value: 'py / サーバー処理（28件・48%）、文書（7件・12%）' },
  { label: 'テストと検証', value: '同一コミット併修 0%（0/28 件）・単独テスト 23 件' },
  {
    label: '公開検証データ参考値（repo単位・v2026.11・117件中計測対象68件）',
    value: '全体中央値 14%（四分位範囲 5〜28%） / 検証文化のある公開OSS群（A群, n=18）中央値 24%',
  },
  {
    label: '変更粒度・改修傾向',
    value:
      '中央値 18 行（IQR 12）・2 file（IQR 1） | 既存改修 84%・新規追加 31% | 21日内fix更新 0%・再編集（磨き直し）21%（n=28）',
  },
];
const outputTraitsHeading = '2. 条件合致した行動特性（固定閾値による機械抽出）';
// 根拠・確度・直近1年・基準は、実物では「 | 」でつないだ 1 行。ここでは項目ごとに分けて並べる。
const factSheets = [
  {
    title: '[複合観測] 長期・定期的な継続保守',
    rows: [
      ['根拠', '2024-01〜2025-11 の 23 か月のうち 23 か月（100%）で変更、変更 58 件'],
      ['確度', '低（n=58）'],
      ['直近1年', '31/58 件（53%）'],
      ['基準', '変更 ≥ 20 件、期間 ≥ 12 か月、活動月比率 ≥ 50%'],
    ],
  },
  {
    title:
      '[単一観測] 同一コミットでのテスト更新が低比率（比率 ≤ 5%：テスト分離更新または別手段での検証）',
    rows: [
      ['根拠', '同一コミットでのテスト更新 0/28 件（0%） / 単独テスト変更 23 件'],
      ['確度', '低（n=28）'],
      ['基準', '本番コード変更に対する同一コミットでのテスト更新比率 ≤ 5%（本番変更 ≥ 20 件）'],
    ],
  },
  {
    title: '[単一観測] 既存ファイル改修中心の変更（改修比率 ≥ 70%）',
    rows: [
      ['根拠', '既存ファイル改修 49/58 件（84%）'],
      ['確度', '低（n=58）'],
      ['基準', '既存ファイル改修コミット比率 ≥ 70%（母数 ≥ 20）'],
    ],
  },
];
const outputTableHeading = '3. 対象プロジェクト一覧';
const outputExample: OutputRow[] = [
  { label: 'リポジトリ', value: 'my-app', strong: true },
  { label: '言語', value: 'py' },
  { label: '実変更(期間)', value: '58 (24-01..25-11)', nowrap: true },
  { label: '主要領域(2区分)', value: 'サーバー処理(48%), 文書(12%)' },
  { label: 'テスト併修(+単独)', value: '0%(+23)', nowrap: true },
  { label: '粒度中央値 / 既存改修', value: '18行・2file / 改修84%' },
  { label: '履歴構造', value: 'linear' },
];
const outputViewpointsHeading = '4. 面談・自己振り返りでの確認観点';
const outputViewpoints = [
  viewpoint,
  '別コミットでのテスト追加有無、または自動テスト以外の検証手段（手動 QA・型検査・監視等）',
  '既存コード保守・改善における技術的負債対応やリファクタリングの進め方',
];

const comparison: OutputRow[] = [
  { label: 'プロジェクト', value: 'my-app' },
  { label: '区分', value: '主要' },
  { label: '主な言語', value: 'py' },
  { label: '本人変更 / 全体', value: '58 / 81' },
  { label: '主要領域（2区分）', value: 'サーバー処理(48%), 文書(12%)' },
  { label: 'テスト併修（同一コミット）', value: '0%（0/28 件）' },
  { label: '単独テスト変更', value: '23 件' },
  { label: '変更粒度（中央値・IQR）', value: '18行 (IQR 12) / 2file (IQR 1)' },
  { label: '既存改修 / 新規追加', value: '改修 84% / 新規 31%' },
  { label: '期間', value: '2024-01〜2025-11' },
  { label: '履歴構造', value: '履歴が一直線' },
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
  outputFunnel,
  outputSummaryHeading,
  outputSummary,
  outputTraitsHeading,
  factSheets,
  outputTableHeading,
  outputExample,
  comparison,
  outputViewpointsHeading,
  outputViewpoints,
  deckCta: (format: string, pages: number): string =>
    `資料をダウンロード（${format}・${pages}ページ）`,
  title: 'Grift｜Gitの記録を面談の質問と推薦文に活かす',
  titleTag: 'Grift｜Gitの記録を面談の質問と推薦文に活かす',
  ogTitle: 'Gitの記録を面談の質問と推薦文に活かす｜Grift',
  kicker: '人材紹介会社・SESの営業や自社の採用担当の方へ',
  h1: '経歴書を読み返しても、推薦理由が書けない',
  lead: '「保守を担当」とある人に、面談で何を聞くか。候補者がGriftで開発履歴（Git）を集計し、共有する記録を選びます。テストの変更件数を見て、どんな不具合を防ごうとしたのかを聞けば、本人の工夫を推薦文に添えられます。',
  leadLink: 'テストの記録と質問例を見る',
  cliPrice: '無償',
  cliPriceNote: '本人が手元で実行',
  trialName: 'テスト導入（PoC）',
  trialPrice: '個別にご案内',
  trialPriceNote: '営業・採用向け画面は準備中',
  trialCta: 'テスト導入を相談する',
  receptionNote: 'ご相談はCor.株式会社のAI受付で承ります。',
  githubCta: 'GitHubでGrift CLIを見る',
  demo: {
    together: '本番コードと一緒にテストを変更',
    separate: 'テストだけを変更',
    unit: '件',
    questionLabel: '面談での質問例',
    question: 'このテストでは、どんな不具合を防ごうとしましたか？',
    reading: '同時に変えた記録が0件でも、テストを書いていないとは限りません。',
  },
  viewpointNote:
    '面談で確認したいことを「確認観点」として表示するのは、本人が名乗ったIDに同意の記録がある場合に限ります。',
  cliDetailSummary: 'Grift CLIを試す手順と実行結果を見る',
  cliFigureLabel: 'Grift CLIの使い方と出力例',
  cmdInstall:
    'uvを用意し、対象のリポジトリで実行します。メールアドレスと件数を確かめてから yes と入力します。',
  cmdTry: 'インストールやPATH設定なしで1回試す',
  cmdMulti: '親フォルダ内の複数のリポジトリをまとめて調べる',
  windows: 'Windowsでの導入手順とPowerShellのよくある質問',
  outputLabel: 'grift me の実行結果',
  outputHeading: '最初に約15行の要点を表示します',
  outputIntro:
    '対話式の端末では、要点の下で番号を選べます。[1]・[2]・[4] は同じ集計を使います。[3] は選んだリポジトリを別に集計します。',
  menuLabel: '番号を選んで表示例を切り替える',
  menu: ['根拠と確認観点', 'プロジェクト比較表', '匿名統計の確認と提供', '全文の表示'],
  outputEvidence:
    '条件に合う記録には、根拠と確度、該当する場合は直近1年の件数が付きます。[単一観測] は一つの指標、[複合観測] は複数の指標、[横断観測] は複数のリポジトリに基づきます。',
  outputFull:
    '全文を一度に見るには grift me --full を使います。行数は記録によって変わります。約45行のレポートから、4つの節を抜き出しました。',
  outputFilter:
    'マージを除き、設定に応じて自動生成ファイルや外部ライブラリも除きます。分岐元から引き継いだ履歴や重複する差分は、判別できた分を除きます。',
  outputTableLabel: 'grift me の実行結果の表',
  outputReading:
    '公開リポジトリの値は参考用です。採用の基準には使えません。変更粒度は変更1件の大きさで、IQRは中央の50%が占める幅です。',
  comparisonHeading: '11列の比較表を保存する',
  comparisonBody:
    'メニューからMarkdown、CSV、JSONで保存できます。ここではMarkdownの1行分を縦に並べました。同じ期間の全員の変更81件のうち、本人の変更は58件です。',
  mdLabel: 'Markdownで保存（grift-projects.md）',
  csvLabel: '24列のCSVで保存（grift-projects.csv）',
  contributeHeading: '匿名統計を送る前に手元で確認する',
  contributeBody:
    '統計の提供は任意です。事前にレポートを作る必要はありません。指標の割合は10ポイント刻みで、件数は対数で区切った範囲で示します。集計対象の人数とコミット総数は実数で残ります。',
  checksHeading: '次の5項目が含まれないかを検査します',
  checks: ['コード本文', 'ファイルパス', 'メールアドレス', 'リポジトリ名とURL', '作者名'],
  previewNote:
    'この操作では送信しません。内容を確認してから提供するかを決めます。結果が実感に合うかを任意で3択から答えられます。',
  sharing: '共有する項目を選び、数値を検算する',
  glossaryLink: '匿名統計と開示範囲の用語を見る',
  cmdVerifyReport: 'リポジトリ用のJSONを元のリポジトリで検算する',
  cmdSave: '本人のIDの設定とレポートを別に保存する',
  cmdVerify: '同じリポジトリと本人の設定を使って再計算する',
  outputCaptionBefore: 'コマンドの詳細は',
  outputCaptionAfter: 'をご覧ください。',
  scenariosHeading: '経歴書に何を添え、面談で何を聞くか',
  scenariosWho1: 'Griftを使うのは、営業や採用担当の方、',
  scenariosWho2: '内製化を進める企業の推進担当の方、',
  scenariosWho3: 'エンジニア本人です。',
  scenariosNavLabel: '立場別の使い方',
  statusHeading: 'Griftの提供状況とテスト導入の例',
  statusNow: '無償公開中',
  statusNowBody:
    'エンジニアが自分のPCで変更を集計し、開示する項目を選びます。計測に生成AIは使いません。',
  statusNowLink: '指標の数え方と限界を見る',
  statusNowGithub: 'GitHubで使い方を読む',
  statusTrial: '個別相談受付中',
  statusTrialBody:
    '例えば保守担当の募集なら、案件の条件と本人が共有した記録を見比べます。推薦文や面談の質問を一緒に検討します。',
  statusNext: '準備中',
  statusNextName: '営業・採用向けの画面',
  statusNextBody:
    '案件に必要な経験と本人の記録を見比べる画面です。テスト導入の結果を踏まえ、2027年の提供開始を目指します。',
  statusNextLink: '対象と費用を見る',
  whoTerm: '誰が使うか',
  whoBody:
    '人材紹介会社・SESの営業、自社開発企業の採用担当、内製化を進める企業の推進担当、エンジニア本人です。',
  whoPhrase: '内製化を進める企業の推進担当',
  valueNote:
    'Cor.の価値観のひとつは「事実を間に置く」です。Griftでは、本人と話すきっかけになる記録を示します。',
  compareHeading: '履歴に残らない仕事は、本人に聞く',
  compareBody:
    '設計会議での判断や口頭のレビューは、Gitの記録だけでは分かりません。記録のない仕事を経験ゼロとは扱いません。',
  compareResume: '経歴書',
  compareResumeBody: '「決済システムの保守を担当」という記載から役割を知ります。',
  compareTest: '実技テスト',
  compareTestBody: '指定した課題で、不具合をどう調べるかを見ます。',
  compareGriftBody: '日々の修正とテストの記録を見て、検証の進め方を聞きます。',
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
  promise2: '同じ条件なら同じ数値です。',
  promise2Body: '対象とコミット、CLIの版、定義と設定をそろえ、grift verify で検算できます。',
  promise3: '通常の計測では送信しません。',
  promise3Body: '名前を伏せるか、どの項目を誰に渡すかは、本人が決めます。',
  pricingHeading: '料金と提供状況',
  pricingLink: '料金とテスト導入の進め方を見る →',
  pypiLink: 'PyPIで配布版を見る →',
  faqHeading: 'よくある質問',
  faqLink: 'FAQをすべて見る',
  ctaHeading: '推薦や面談の準備を試したい方へ',
  ctaBody:
    '運営会社のCor.株式会社がAI受付で承ります。最初のご相談に、候補者の個人情報や実際のコード、機密資料、認証情報は不要です。',
  ctaContactLink: '相談前のご案内',
  asOf: '掲載情報の基準日',
  howtoName: 'Griftを使って、根拠とともにエンジニアを推薦する手順',
  howtoDescription:
    '候補者本人がGrift CLIを手元で実行し、検算できる事実を共有してから、営業が根拠を添えて推薦するまでの5ステップ。',
};
