import { tepAlignmentTool, tepFacts, tepReportOpening } from '@/config/tep';
import { griftArticles, griftCli } from '@/config/site';

/** /tep/ の文。英語は en/tep-page.ts。キーの形は型でそろえる。 */
const example = tepFacts.cochangeExample;
const qiitaArticle = griftArticles.find((article) => article.platform === 'Qiita');

const tocItems = [
  { id: 'why', label: '作った理由' },
  { id: 'what', label: 'TEPが見るもの' },
  { id: 'how', label: '数え方の決まり' },
  { id: 'not', label: 'しないこと' },
  { id: 'compare', label: '自己申告の診断との違い' },
  { id: 'use', label: '使い方' },
  { id: 'next', label: '次に読むもの' },
];

const rules = [
  {
    title: '数え方と件数を一緒に出す',
    body: `どの数値にも「何件のうち何件か」と、数え方の版、どの時点の記録を数えたかを付けます。たとえば、本番のコードを変えた${example.denominator}件のコミットのうち${example.numerator}件で、テストも一緒に変えていたとします。割合だけなら${example.ratio}ですが、TEPは「${example.denominator}件のうち${example.numerator}件」と読める形で残します。数えた件数が${tepFacts.minCount}件に満たないときは、割合を出さずに件数だけを示します。`,
  },
  {
    title: '見えないものは「見えない」と書く',
    body: '記録がない、件数が少ない、テストの仕組みが見つからないなど、数えられなかったものは0にせず、理由を付けて「未観測」と出します。非公開の仕事や、育児・病気などでgitに写らない期間を、実績がないとは読みません。利用規範の第1条で決めています。',
  },
  {
    title: '同じ条件で数値を検算する',
    body: `${griftCli.measurement}${griftCli.verification}検算の結果は、一致（VERIFIED）・不一致（MISMATCH）・検証不能（CANNOT_VERIFY）のいずれかです。`,
  },
  {
    title: '文にするときも、数字から決まった表で選ぶ',
    body: `${tepReportOpening.body}${tepReportOpening.consent}`,
  },
  {
    title: '手元で計測し、共有する範囲は本人が決める',
    body: `${griftCli.dataHandling}共有するかどうか、どのリポジトリを出すかは本人が決めます。リポジトリ名や作者名を伏せたり（--anonymize）、出す項目を絞ったり（--disclosure-level）もできます。選んで出したことも、受け取る側に分かる形で残ります。`,
  },
];

const compareRows = [
  {
    aspect: '元にするもの',
    selfReport: '質問への本人の回答',
    tep: 'gitに残った変更の記録',
  },
  {
    aspect: 'ごまかしやすさ',
    selfReport: '答え方しだいで結果が変わり、見せたい自分に寄せて答えることもできる',
    tep: '記録の量は増やせる（毎日小さな変更を記録すれば、変更を記録した日数は増える）。TEPは量を点数にせず、誰の変更かを分けて、件数と一緒に出す。レポートを書き換えれば、計算し直したときに食い違いが分かる',
  },
  {
    aspect: 'ラベル',
    selfReport: 'タイプの名前が付く',
    tep: 'タイプや等級の名前は付けない。数えた値と件数を出し、文にするときも、その数から決まった表で選ぶ',
  },
  {
    aspect: '案件と照らせるか',
    selfReport: '結果は性格の傾向で、案件で求める作業とは物差しが違う',
    tep: '案件が求める作業の区分・テストの種類・変更のペースと、項目ごとに並べられる',
  },
];

// 架空の例。比べ方は grift-cli の alignment（v0.9.1）と同じだが、数値と項目は説明のためのもの。
const exampleRows = [
  {
    item: 'サーバー側の変更',
    required: '求める',
    observed: '31件のうち12件',
    comparison: '重なり',
  },
  {
    item: `直近${tepFacts.rhythmWindowDays}日に変更を記録した日数`,
    required: '20日以上',
    observed: '14日',
    comparison: '範囲外',
  },
  { item: '結合テスト', required: '求める', observed: '0件', comparison: '0件' },
  {
    item: 'レビューなどの記録（GitHubなどから書き出したもの）',
    required: '求める',
    observed: '渡されていない',
    comparison: '未観測',
  },
  {
    item: 'データの変更',
    required: '書いていない',
    observed: '31件のうち3件',
    comparison: '要求なし',
  },
];

// 案件側の手順のうち、道具の説明とコマンドは config/tep.ts の tepAlignmentTools を id で引く。
const projectTool = tepAlignmentTool('project');
const alignTool = tepAlignmentTool('align');
const teamTool = tepAlignmentTool('team');
const salesSteps = [
  {
    title: '候補者に実行してもらう',
    body: '候補者本人に、手元でGrift CLIを実行してもらいます。共有するかどうか、どのリポジトリを出すかは本人が決めます。',
  },
  { title: `案件で求めることを書き出す（${projectTool.command}）`, body: projectTool.description },
  { title: `候補者の記録と並べる（${alignTool.command}）`, body: alignTool.description },
  {
    title: '面談で聞くことを決める',
    body: '「範囲外」や「0件」は、能力が足りないという意味ではありません。並びを見て、何があったのかを聞くきっかけにしてください。',
  },
  { title: `チームで見る（${teamTool.command}）`, body: teamTool.description },
];

const engineerSteps = [
  `${griftCli.installCommand} でインストールし、リポジトリの中で ${griftCli.firstRunCommand} を実行します。数えるメールと件数が画面に出るので、自分のものなら yes と入力して、同意を記録します。すると、担った領域・テストの添え方・変更粒度・見られる傾向と、面談で確認したいことをまとめた確認観点が、本人向けの1枚として出ます。複数のリポジトリを振り返るときは、grift me のあとに場所を並べます。`,
  '出てきた数字が自分の経験と合っているかを確かめてください。数字だけでは誤解されそうなところや違和感があれば、GitHubのIssuesで教えてください。',
  '共有するかどうか、どのリポジトリを出すかは自分で決められます。非公開のリポジトリでも、集計した値だけを渡せます。コードを相手に見せる必要はありません。',
  `${griftCli.verification}「未観測」は数えられなかったという意味です。非公開の仕事やgitに残らない期間の実績は分かりません。`,
];

const nextReads = [
  {
    href: griftCli.metricsGuide,
    label: '指標の読み方（metrics-guide）',
    detail: '数値ごとに、何が分かって何が分からないかを解説した文書です（GitHub）。',
    external: true,
  },
  {
    href: griftCli.norms,
    label: '利用規範（norms）',
    detail: 'TEPと呼んでよい使い方の条件を7条で定めています（GitHub）。',
    external: true,
  },
  {
    href: '/faq/',
    label: 'よくある質問',
    detail: '計測のしかた、データと同意、料金と始め方をまとめています。',
    external: false,
  },
];

export const tepPage = {
  tocItems,
  rules,
  compareRows,
  exampleRows,
  salesSteps,
  engineerSteps,
  nextReads,
  /** 次に読む物語。物語の無い言語では空にする */
  stories: [
    { id: 'story-ai-activity', detail: '誰の変更かを分けて数える場面です。' },
    { id: 'story-score-cutoff', detail: '点数にすると消える条件の話です。' },
  ],
  articleReads: qiitaArticle
    ? [
        {
          href: qiitaArticle.url,
          label: `${qiitaArticle.title}（${qiitaArticle.platform}）`,
          detail: `代表・${qiitaArticle.author}の技術の記事。何を数え、何を言えないかを書いています。`,
          external: true,
        },
      ]
    : [],
  noteLink: (platform: string, title: string): string =>
    `この話は、${platform}の「${title}」に詳しく書きました`,
  tags: ['Grift', 'TEP', 'git', '利用規範'],
  listSeparator: '、',
  title: 'TEPとは',
  titleTag: 'TEPとは｜git履歴から確かめられる事実を取り出す方法｜Grift',
  ogTitle: 'TEPとは｜Grift',
  description:
    'TEP（Technical Evidence Pipeline）は、Griftがgit履歴から確かめられる事実を取り出す方法です。記録した条件で計測をやり直せます。点数や順位はつけません。TEPが見るもの、数え方の決まり、紹介会社・SESの営業や採用担当、エンジニア本人の使い方を説明します。',
  breadcrumb: 'TEPとは',
  h1: 'git履歴から、確かめられる事実を取り出す方法',
  intro1:
    'TEP（Technical Evidence Pipeline）は、Griftがgit履歴から確かめられる事実を取り出す方法です。どの記録をどう数えたかが分かり、受け取った側は同じ条件で検算できます。',
  intro2:
    '点数や順位はつけず、案件で求められることと項目ごとに並べて、面談で聞くことを具体的にします。',
  whyHeading: 'TEPを作った理由',
  why1: '2026年8月12日、僕のGitHubの草（contribution）は、1日で280件になりました。8月1日から23日までで2,907件です。GitHubの数え方ではコミットのほかに、Issueやプルリクエスト、レビューも含みます。',
  why2: 'AIで量を増やせることは、もう十分に分かりました。でも、この280件で、僕の何が分かるのか。',
  why3: '何を作ったのか。本番のコードを変えたとき、テストも触ったのか。新しく立ち上げたのか、誰かが作ったものを保守したのか。一人で作ったのか、チームで触ったのか。そこまでは、草の濃さだけでは分かりません。',
  why4: 'スキルシートの「Java 5年」も同じです。Javaに関わった期間は分かります。でも、その5年で何をしてきたのかは、数字だけでは分かりません。経歴書に書いてあることも、本人の申告のままでは確かめにくい。',
  why5: '期間も量も必要な事実です。ただ、それをそのまま技量に読み替えるのは違う。だから、git履歴から確かめられる事実だけを取り出す方法を作りました。それがTEPです。',
  why6: '健康診断の血圧に、高い・低いの優劣はありません。人によって、状況によって、求められる値が違うだけです。エンジニアの仕事の仕方も、案件によって求められるものが違います。点数で並べるのではなく、案件が求めることと、その人の記録を並べて見られるようにしたい。TEPはそのための方法です。',
  whatHeading: 'TEPが見るもの',
  what1:
    'TEPが読むのは、git履歴だけです。gitは、エンジニアがコードの変更を記録していく道具です。誰が・いつ・どのファイルを変えたかが変更1件ずつ残り、この1件をコミット、記録をまとめた置き場をリポジトリと呼びます。',
  what2: '知りたい項目を開くと、何を数えたか、数字からは何が分からないかを確認できます。',
  canTell: '分かること',
  cannotTell: '分からないこと',
  cliName: 'CLIの出力では',
  termsSummary: '用語の対応表（このページの言い方・サイトの用語・CLIの出力での名前）',
  termsIntro:
    'CLIの出力や文書を読むときの手がかりです。サイトのほかのページでは真ん中の列の用語を括弧に添えています。',
  termsLabel: '用語の対応表',
  termsCaption: 'このページの言い方、サイトの用語、CLIの出力での名前の対応',
  termPlain: 'このページの言い方',
  termSite: 'サイトの用語',
  termCli: 'CLIの出力での名前',
  termSitePrefix: 'サイトの用語',
  howHeading: '数え方の決まり',
  notHeading: 'TEPがしないこと',
  not1: 'TEPは、1つにまとめた点数（合成スコア）、人を並べた順位、合否、「この人を薦める」という推薦を出しません。違う観測を1つの数に丸めると、何をどの件数で数えたかが消えてしまうからです。案件の要求と並べるときも、総合点や推薦にはまとめません。判断するのは人です。',
  not2: '使い方の決まりもあります。数値だけで足切りする、記録がないことを実績がないと読む、本人の同意なく他人を測る、組織の人を常に比べる評価表に使う、といった使い方は、利用規範（norms・7条）でTEPと呼ばないことにしています。',
  normsLink: '利用規範（norms）を読む',
  compareHeading: '自己申告の診断との違い',
  compareIntro:
    '人に順位をつけない点は、MBTIのような自己申告の性格診断と同じです。違うのは、何を元にして、何を出すかです。',
  compareLabel: '自己申告の性格診断とTEPの比較表',
  compareCaption: '自己申告の性格診断とTEPの比較',
  compareAspect: '観点',
  compareSelf: '自己申告の性格診断（MBTIなど）',
  compareNote:
    'どちらが優れているという話ではありません。自己申告の診断は、本人が自分をどう捉えているかを知る手がかりになります。TEPは、受け取った側がgitに残った仕事の仕方を確かめるための方法です。目的が違う道具です。',
  useHeading: '使い方',
  useSalesHeading: '紹介会社・SESの営業の方、案件の担当の方へ',
  useSalesSummary: '候補者に共有をお願いしてから面談までの手順とコマンド',
  exampleNote: 'サンプルデータで照合すると、こう並びます。',
  exampleNoteBody: '案件の要求と候補者の記録のどこが重なり、どこを面談で聞くとよいかが分かります。',
  exampleLabel: 'サンプルデータの照合表',
  exampleCaption: 'サンプルデータ: 案件の要求と候補者の記録の並び',
  exampleItem: '項目',
  exampleRequired: '案件側の要求',
  exampleObserved: '候補者の記録',
  exampleComparison: '並び',
  exampleReading:
    '「範囲外」の項目からは「直近の半年は、どんな時期でしたか」と聞けます。結合テストが「0件」でも、別のリポジトリや非公開の仕事で書いていたのかもしれません。並びは答えではなく、聞くことを決める材料です。',
  useSalesNow:
    'いまはCLIでの操作です。営業向けの画面はテスト導入（PoC）に向けて準備を進めています。',
  trialCta: 'テスト導入を相談する',
  useEngineersHeading: 'エンジニアの方へ',
  useEngineersSummary: 'Grift CLIの入れ方と手元での確認方法',
  githubCta: 'GitHubでGrift CLIを見る',
  issuesCta: 'Issuesで違和感を伝える',
  nextHeading: '次に読むもの',
  authorHeading: 'このページを書いた人',
  ctaHeading: '自社の推薦や採用の業務で、確かめてみませんか。',
  ctaLead:
    '紹介会社さま・SES企業さま・自社開発企業さまのテスト導入（PoC）は、Cor.株式会社のAI受付で承っています。エンジニアの方は、GitHubからすぐに試せます。',
  faqCta: 'よくある質問を見る',
};
