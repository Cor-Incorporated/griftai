import { griftCli } from '@/config/site';
import { tepComparisonSummary, tepFacts, tepReportOpening, validationText } from '@/config/tep';

export interface FaqItem {
  question: string;
  answer: string;
  /** 答えのあとに出す、くわしい説明へのリンク（構造化データには入れない） */
  link?: { href: string; label: string };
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
        answer: `git履歴から、誰の変更か（本人・ほかの人・bot・自動生成されたファイル・fork元から引き継いだ記録などの区別）、どの部分を変えたか（画面・サーバー側・データ・テスト・文書など${tepFacts.surfaceCount}の区分）、変更1件の大きさ（行数とファイル数の中央値）、変更のペース（直近${tepFacts.rhythmWindowDays}日に変更を記録した日数と、変更の間隔）、テストも一緒に変えた割合とテストの種類、どんなリポジトリか（関わった人の数や取り込みの記録の割合など）を数えます。修正でのやり直しの割合も出しますが、傾向の記録として扱い、合否には使いません。指定したときだけ、いまのコードがどれだけ最近書かれたか（コードの新しさ）も出します。2〜3個の観測を組み合わせた「見られる傾向」も、本人向けの1枚に出ます（出ない人もいます）。どの数値にも「何件のうち何件か」が付き、職種や能力を決めるものではありません。`,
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
        answer: `観測できなかったものは「実績なし」ではなく、理由付きの「未観測」として出します。数えた件数が${tepFacts.minCount}件に満たないときは、割合を出さずに件数だけを示します。gitに写らない仕事や非公開の経歴を不利に読む使い方は、利用規範で禁止しています。`,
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
        answer: `確かめられます。${griftCli.contributeDryRun}`,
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
          'Grift CLI は無償（MITライセンス）です。紹介会社さま・SES企業さま・自社開発企業さまのテスト導入（PoC）は、対象・件数に応じて個別にご案内しています。企業向けの正式版は2027年の提供開始を目指しており、価格は決まってからお知らせします。',
      },
      {
        question: 'どうやって始めればよいですか？',
        answer: `エンジニアの方は、${griftCli.installCommand} でインストールし、リポジトリの中で ${griftCli.firstRunCommand} を実行してください。インストールも PATH の設定もせずに、今すぐ1回だけ試すときは ${griftCli.tryCommand} を使います。複数のリポジトリをまとめて振り返るときは ${griftCli.multiRepoCommand} のように親のフォルダを渡し、全プロジェクトの表は ${griftCli.csvCommand} で CSV に書き出せます。${griftCli.releaseNote}手元に適したPythonがなければ、uvが用意します。uvを使わない場合は、Python ${griftCli.pythonRequires}の環境で pipx install ${griftCli.packageName} を使えます。ホストに Python を入れずに、grift-cli のリポジトリから作った Docker イメージでも実行できます。Docker での詳しい手順と注意点は、grift-cli の README をご覧ください。紹介会社さま・SES企業さま・自社開発企業さまは、Cor.株式会社のAI受付でテスト導入（PoC）についてご相談ください。`,
      },
      {
        question: 'Windows では、どう始めればよいですか？',
        answer: `PowerShell で、次の順に進めます。まず、PowerShell を通常の権限で開きます。「管理者として実行」で開くと、winget でのインストールが拒否されることがあります。次に ${griftCli.windowsUvCommand} を実行し、ウィンドウを右上の × で閉じて、開き直します。続けて ${griftCli.installCommand} と ${griftCli.updateShellCommand} を実行し、Windows Terminal か PowerShell をもう一度 × で閉じて開き直してから、${griftCli.firstRunCommand} を実行します。`,
      },
      {
        question:
          'Windows で古い Python の設定が残っていて、pip が動きません。Python を入れ直す必要はありますか？',
        answer:
          '入れ直す必要はありません。uv は pip を使わずに Grift CLI を入れ、手元に適した Python がなければ、いまの Python とは別に用意します。pip が動かないままでも、上の手順で使えます。',
      },
      {
        question: 'Windows でインストールした直後に、grift が見つからないと出ます。',
        answer: `${griftCli.updateShellCommand} を実行したあと、ターミナルをタブだけでなく、ウィンドウ右上の × で完全に閉じて開き直してください。PATH の設定は、開き直したウィンドウから効きます。それでも見つからないときは、PATH の設定を通さずに動く ${griftCli.tryCommand} で実行できます。`,
      },
      {
        question: 'Team Beta や Estimate Audit はまだ申し込めますか？',
        answer:
          '2026年10月に取り下げたため、新しいお申し込みは受け付けていません。以前のプランについてのお問い合わせは、AI受付でお受けします。',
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
  ctaLead: '推薦や採用の流れをお聞かせいただければ、テストの範囲と費用を個別にご案内します。',
  trialCta: 'テスト導入を相談する',
  githubCta: 'GitHubでGrift CLIを見る',
  pricingCta: '料金と提供状況を見る',
};
