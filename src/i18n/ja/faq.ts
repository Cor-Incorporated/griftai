import { griftCli } from '@/config/site';
import {
  cochangeCountNote,
  standaloneTestDefinition,
  tepComparisonSummary,
  tepFacts,
  tepReportOpening,
  validationText,
} from '@/config/tep';

export interface FaqItem {
  question: string;
  answer: string;
  steps?: { text: string; commands?: string[] }[];
  /** 答えのあとに出す、くわしい説明へのリンク（構造化データには入れない） */
  link?: { href: string; label: string };
}

/** 画面の手順と検索向けの回答に同じコマンドを載せる。 */
export function faqProcedure(question: string, steps: NonNullable<FaqItem['steps']>): FaqItem {
  const answer = steps.flatMap(({ text, commands }) => [text, ...(commands ?? [])]).join(' ');
  return { question, answer, steps };
}

const faqSections: Array<{ id: string; name: string; faqs: FaqItem[] }> = [
  {
    id: 'about-grift',
    name: 'Griftについて',
    faqs: [
      {
        question: 'Griftとは何ですか？',
        answer:
          'エンジニアのGit履歴から「確かめられる事実」を取り出すOSSのコマンドラインツール（Grift CLI）です。点数や順位はつけません。受け取った人は、計測条件をそろえてレポートの数値を検算できます。Cor.株式会社が開発・公開しています。',
      },
      {
        question: '誰のためのツールですか？',
        answer:
          '人材紹介会社・SESの営業の方が「なぜこの方を薦めるのか」を根拠とともに伝えるため、自社開発企業の採用担当の方が候補者本人の共有した記録から、どんな仕事をしてきたかを確かめるため、そしてエンジニア本人が経歴書に検算できる事実を添えるためのツールです。内製化を進める企業の推進担当の方も、内製化で社内エンジニアを採用する際に活用できます。',
      },
      {
        question: 'TEPとは何ですか？',
        answer:
          'Griftが使っている方法の名前で、Technical Evidence Pipeline の略です。エンジニアのGit履歴から、誰の変更か、どの部分をどんなペースで変えたか、テストも一緒に変えたかといった事実を取り出します。点数や順位はつけません。利用規範（norms）を守る使い方だけを「TEP準拠」と呼びます。',
        link: { href: '/tep/', label: 'TEPとは（考え方と使い方）' },
      },
      {
        question: '以前の「AI見積支援ツール Grift」とは違うものですか？',
        answer:
          '同じ製品の方針を変えたものです。Griftは2026年2月に見積支援のWebアプリとして始まり、8月に計測の部分をCLIとして切り出し、9月に旧Webアプリの提供を止めました。いまは、git履歴から確かめられる事実を取り出すCLIと、紹介会社さま向けの推薦支援に取り組んでいます。',
      },
    ],
  },
  {
    id: 'how-it-works',
    name: '計測のしかた',
    faqs: [
      {
        question: 'AIでエンジニアを評価するのですか？',
        answer:
          'いいえ。計測にAI（LLM）は使いません。1つにまとめた点数（合成スコア）・順位・合否・等級も出しません。出すのは「何件のうち何件か」が付いた値（検査値）で、判断するのは人です。',
      },
      {
        question: '何を観測しますか？',
        answer: `誰の変更かを${tepFacts.originClassCount}種類に分けて確認します。これとは別に、画面やサーバー側、文書など${tepFacts.surfaceCount}の作業領域で変更を数えます。変更粒度は1件ごとの行数とファイル数の中央値、四分位範囲で示します。テスト併修率は本番コードを変えた件数のうち、同じコミットでテストも変えた割合です。実装とテストを分けて記録する場合もあるので、単独テスト変更の件数も併記します。${standaloneTestDefinition}`,

        link: { href: '/tep/#what', label: 'TEPが見るもの（それぞれで分からないこと）' },
      },
      {
        question: 'レポートには、どんな文が出ますか？',
        answer: `${tepReportOpening.body}${tepReportOpening.consent}`,
        link: { href: '/tep/#how', label: 'TEPの数え方の決まり' },
      },
      {
        question: '案件で求められることと、どう照らし合わせますか？',
        answer: `案件で求める作業の区分・テストの種類・変更のペースなどを、案件側が項目ごとに書き出します（grift project）。grift align はその要求と候補者の記録を項目ごとに並べ、${tepComparisonSummary}で示します。総合点・順位・合否は計算しません。${tepReportOpening.alignQuestions}「範囲外」は能力が足りないという意味ではなく、面談で聞くことを決める手がかりです。チームで見るとき（grift align --team）は要求を満たす人数だけを出し、${tepFacts.minTeamSize}人未満のチームでは集計しません。`,
        link: { href: '/tep/#use', label: '使い方と照合の例' },
      },
      {
        question: '同じ数値を再現するには、どの条件をそろえますか？',
        answer: `${griftCli.measurement}${griftCli.verification}検算の結果は、一致（VERIFIED）・不一致（MISMATCH）・検証不能（CANNOT_VERIFY）のいずれかです。`,
      },
      {
        question: 'コミットが少ない人や、非公開（private）の仕事が多い人は不利になりませんか？',
        answer: `観測できなかったものは「実績なし」ではなく、理由付きの「未観測」として出します。${cochangeCountNote}gitに写らない仕事や非公開の経歴を不利に読む使い方は、利用規範で禁止しています。`,
      },
      {
        question: '指標の信頼性はどう確かめていますか？',
        answer: validationText.faq,
        link: { href: griftCli.validation, label: '検証の詳しい数字（validation）' },
      },
    ],
  },
  {
    id: 'privacy',
    name: 'データと同意',
    faqs: [
      {
        question: 'リポジトリやコードはどこかに送られますか？',
        answer: griftCli.dataHandling,
      },
      {
        question: '共有する前に、リポジトリ名や作者名を伏せられますか？',
        answer: `伏せられます。${griftCli.anonymize}ただし、検算のために渡す本人のファイルには、著者名から作ったIDが残ります。IDも伏せるときは、--id で別のIDを指定してください。`,
      },
      {
        question: '共有する項目を絞れますか？',
        answer: `絞れます。${griftCli.disclosure}受け取った人は、記録に残った同じ範囲で grift verify を実行して検算できます。`,
      },
      {
        question: '計測結果を提出する前に、中身を確かめられますか？',
        answer: `${griftCli.contributeDryRun}提出先は公開のGitHubリポジトリです。`,
      },
      {
        question: '非公開（private）のリポジトリでも使えますか？',
        answer:
          '使えます。手元で計測し、本人が選んだ集計値だけを共有できます。集計値を伝えるだけなら、コードを見せる必要はありません。受け取った人は、同じリポジトリを手元に用意して数値を検算できます。',
      },
      {
        question: '本人の同意なく、他人を測ってもよいですか？',
        answer:
          '本人の同意なく個人の分析をする使い方は、利用規範で「非準拠」としています。テスト導入でも、実行と共有は候補者本人が行う流れを前提にしています。',
      },
      {
        question: '検算のために渡す、本人を表すファイルに、メールアドレスは入りますか？',
        answer:
          '生のメールアドレスは入りません。入るのは、本人を表すID、メールから計算した値（SHA-256）、本人の同意の記録です。受け取った側は、同じリポジトリを手元に用意して、grift verify で計算し直せます。',
      },
    ],
  },
  {
    id: 'pricing',
    name: '料金と導入',
    faqs: [
      {
        question: '料金はいくらですか？',
        answer:
          'Grift CLI は無償（MITライセンス）です。紹介会社さま・SES企業さま・自社開発企業さまのテスト導入（PoC）は、対象・件数に応じて個別にご案内しています。営業・採用向けの読み解き画面（企業向けの正式版）は2027年の提供開始を目指しています。価格は未定です。',
      },
      {
        question: 'どうやって始めればよいですか？',
        answer: `${griftCli.releaseNote}Gitとuvを用意して、${griftCli.installCommand} でインストールします。自分の変更があるリポジトリで ${griftCli.firstRunCommand} を実行してください。画面のメールアドレスと件数が自分の記録と合っていたら、yes と入力します。1回だけ試すなら、uvが使える環境で ${griftCli.tryCommand} を実行できます。`,
        link: { href: '/faq/#windows', label: 'Windowsでの手順と困ったときの対処' },
      },
      {
        question: '実行すると、何が表示されますか？',
        answer: `${griftCli.menu}最初から全文（約45行）を読むには ${griftCli.fullCommand} を実行します。`,
      },
      {
        question: '複数のプロジェクトを比べて保存できますか？',
        answer: `${griftCli.multiRepoCommand} のように、複数のリポジトリが入った親フォルダを指定します。親フォルダの中で ${griftCli.outputCommand} を実行すると、11列の比較表を grift-projects.md に保存します。${griftCli.csvCommand} なら、24列のデータを grift-projects.csv に保存します。`,
      },
      {
        question: '受け取ったJSONの数値を検算するには？',
        answer: `リポジトリ全体のレポートなら、同じ履歴のあるフォルダで ${griftCli.verifyCommand} を実行します。本人用のJSONには、作成時に保存した識別ファイルも --identity で指定します。複数のリポジトリをまとめた場合は --repos で元と同じ順に指定します。`,
        link: { href: griftCli.github, label: '検算に必要なファイルとコマンドの例' },
      },
      {
        question: 'Team Beta や Estimate Audit はまだ申し込めますか？',
        answer:
          '2026年10月に取り下げたため、新しいお申し込みは受け付けていません。以前のプランについてのお問い合わせは、AI受付でお受けします。',
      },
    ],
  },
  {
    id: 'windows',
    name: 'Windowsでの導入',
    faqs: [
      faqProcedure('WindowsのPowerShellでどう始めればよいですか？', [
        {
          text: '通常の権限でPowerShellを開きます。「管理者として実行」を選ぶと、winget がインストールを拒む場合があります。',
        },
        {
          text: '次のコマンドでuvを入れ、右上の × でウィンドウを閉じて開き直します。',
          commands: [griftCli.windowsUvCommand],
        },
        {
          text: '次の2行を順に実行し、Grift CLIを入れて実行場所を登録します。',
          commands: [griftCli.installCommand, griftCli.updateShellCommand],
        },
        {
          text: 'Windows TerminalかPowerShellのウィンドウを右上の × で閉じて開き直します。自分のGitリポジトリに移動して、版を確認してから実行します。',
          commands: [griftCli.versionCommand, griftCli.firstRunCommand],
        },
      ]),
      {
        question: '古いPythonの設定が残り、pip が動きません。Pythonを入れ直す必要はありますか？',
        answer:
          'Pythonの削除や再インストールは不要です。uv は pip を使わずにGrift CLIを入れます。適したPythonがなければ、uv が別に用意します。',
      },
      {
        question: 'インストールしたのに grift が見つかりません。',
        answer: `${griftCli.updateShellCommand} を実行します。タブを閉じるだけでは、コマンドの検索先（PATH）が更新されないことがあります。右上の × でウィンドウごと閉じて開き直し、${griftCli.versionCommand} を実行してください。`,
      },
      {
        question: 'PATHの設定が反映される前に試せますか？',
        answer: `uv が使えるなら、自分のGitリポジトリで ${griftCli.tryCommand} を実行します。Grift CLIのインストール先をPATHに登録する前でも試せます。`,
      },
    ],
  },
];

/** /faq/ の文。英語は en/faq.ts。キーの形は型でそろえる。 */
export const faq = {
  faqSections,
  title: 'よくある質問 — git履歴から確かめられる事実を取り出す Grift',
  titleTag: 'Griftのよくある質問｜計測のしかた・データの扱い・料金',
  ogTitle: 'Griftのよくある質問｜Grift',
  description:
    'Grift（Grift CLI）のよくある質問です。AIで人を評価するのか、何を観測するのか、データはどこへ行くのか、本人の同意、料金と始め方などをQ&A形式でまとめています。',
  breadcrumb: 'よくある質問',
  h1: 'Griftを使う前のよくある質問',
  subtitle: 'Grift（Grift CLI）について、使う前に確認されやすい内容をまとめました。',
  navLabel: '質問カテゴリ',
  ctaHeading: '推薦や採用の業務で使えるか、自社でテストしてみませんか。',
  ctaLead:
    '推薦や採用の流れをお聞かせいただければ、テストの範囲と費用を個別にご案内します。初回のご相談に候補者の氏名、ソースコード、機密資料、認証情報は不要です。',
  trialCta: 'テスト導入を相談する',
  githubCta: 'GitHubでGrift CLIを見る',
  pricingCta: '料金と提供状況を見る',
};
