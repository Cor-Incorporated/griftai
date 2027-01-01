/**
 * TEP（Technical Evidence Pipeline）の説明に使う言葉と、TEP が数えるものの一覧。
 * /tep/、トップの「観測すること」（ProductShowcase）、FAQ、llms.txt、構造化データがここを読む。
 *
 * 読み手の中心は、紹介会社・SES の営業と案件の担当（非エンジニア）、自社開発企業の採用担当、内製化を進める企業の推進担当、エンジニア本人。
 * 本文は平易な言い方（plain）を主にし、サイトの用語（site。2026-10-25 の #77 で決めた訳語）は括弧に添える。
 * CLI のキー名（下線を含む名前と、report-v2 のような版付きの出力形式の名前。規則は
 * scripts/lib/cli-key-names.mjs）は、このファイルの `cli` / `cliNote` の値にだけ書き、ページはここから読んで出す。
 * ほかの場所にキー名を書くと `npm run check:terms`（scripts/check-plain-terms.mjs）と e2e が落ちる。
 * 英語の指標名（test co-change など）とコマンド名は、元の語として括弧や脚注に出してよい。
 *
 * 出典は Cor-Incorporated/grift-cli の v1.1.2。計測条件と既存の検証用データは前の版から変更なし。
 * 画面と比較表の用語は src/tep_core/person_render.py、匿名統計は contribution_v2.py も参照。
 * どの版で確かめたかは tepFactsConfirmedWith に書き、site.ts の griftCli.version と一致することを
 * tests/unit/tep-facts.test.ts が検査する。数は tepFacts にまとめた:
 * - 変えた部分: src/tep_core/v2_constants.py の SURFACES と path_surface.py（ファイルの場所と拡張子で分ける）
 * - 変更のペース: rhythm.py（間隔の中央値と 90 パーセンタイル、短い間隔と長い間隔の割合）
 * - テストの付け方: paths.py の classify_commit_test_role、timeline.py の summarize、verification_profile.py
 * - いまのコードの新しさ: survival.py（いまの行の経過日数に exp(-日数/180) の重みを付けた平均）。
 *   180 日後に残った行の割合ではない。サイトの用語は 2026-10-26 に「定着率」から「コードの新しさ」へ改めた
 *   （「定着」とは逆向きに読めるため。grift-cli 0.9.0 の metrics-guide と同じ語で、英語は Code recency）
 * - 関わり方: role_profile.py（同意の記録がある identity のときだけ出る）
 * - 案件との並び: docs/alignment-schema.md の comparison と complementarity.py の MIN_TEAM_SIZE
 * サイトの用語と CLI の語の対応は、CLI 側の docs/metrics-guide.md の対応表（0.8.0 から）にもある。
 * 4 つの観点の平易な言い方とサイトの用語は、grift-cli 0.9.0 の Markdown の見出し（docs/metrics-guide.md の
 * 「Markdown の観点の呼び名」）と同じ。0.9.0 で CLI 側がサイトの言い方にそろえた（grift-cli の CHANGELOG 0.9.0）。
 */

/**
 * tepFacts を grift-cli のどの版のコードで確かめたか。
 * site.ts の griftCli.version を上げたら、tepFacts の数を新しい版で確かめ直してから、ここも上げる。
 * 版を上げるときは、公開リポジトリでの検証の数（validationFacts）も確かめ直す。
 * 2 つがずれると tests/unit/tep-facts.test.ts が両方の値を挙げて落ちる。
 */
export const tepFactsConfirmedWith = '1.1.2';

/** grift-cli のコードで決まっている数（確かめた版は tepFactsConfirmedWith）。本文に出す数はここから読む */
export const tepFacts = {
  /** テスト併修率などを表示するために必要な母数（MIN_POPULATION_FOR_RATES、person.py の MIN_POOLED） */
  minCount: 20,
  /** 帰属の分類の数（origin） */
  originClassCount: 11,
  /** 変えた部分の区分の数（SURFACES） */
  surfaceCount: 11,
  /** 変更のペースを数える窓の日数（RHYTHM_WINDOW_DAYS） */
  rhythmWindowDays: 180,
  /** 短い間隔とみなす日数（burst_share の境界） */
  burstGapDays: 2,
  /** 長い間隔とみなす日数（long_gap_share の境界） */
  longGapDays: 30,
  /** 再編集を数える窓の日数（rework） */
  reworkWindowDays: 21,
  /** いまのコードの新しさで重みの目安にする日数（survival の TAU_DAYS） */
  survivalTauDays: 180,
  /** チームで集計する最少の人数（MIN_TEAM_SIZE） */
  minTeamSize: 3,
  /**
   * 「何件のうち何件か」の説明に使う架空の例。実在の人やリポジトリの値ではない。
   * Grift CLI の README の例（架空の例「40 件のうち 12 件」）とそろえている。
   * 以前は公開リポジトリ click の値（検証用に選んだ 1 人分）を載せていたが、実在の人の数値を
   * 公開面に出さない方針（2026-10-25、README と同じ）に合わせて差し替えた。
   */
  cochangeExample: { numerator: 12, denominator: 40, ratio: '0.3' },
} as const;

/** /tep/ と FAQ で共通の数え方。grift me の要約は person_render.py の _summary_overview_lines を参照。 */
export const cochangeCountNote = `本番コードを変えたコミットが${tepFacts.minCount}件未満のとき、grift me の要約ではテスト併修率を出さず、件数だけを示します。`;
export const standaloneTestDefinition =
  '本番コードを変えずにテストを変えたコミットを数えます。文書や設定を一緒に変えた場合も含みます。';

/** 出典: grift-cli の src/tep_core/patterns.py:21-40・src/tep_core/timeline.py:23 */
export const patternFacts = {
  areaMin: 20,
  areaShare: 40,
  areaTestShare: 40,
  docsMin: 5,
  docsShare: 30,
  docsMonths: 3,
  sprintMin: 20,
  sprintShare: 50,
  sprintWindowDays: 30,
  steadyMin: 20,
  steadySpanMonths: 12,
  steadyActiveShare: 50,
  mergeMin: 20,
} as const;

/**
 * 出典: grift-cli の `corpus/DISCRIMINANT-v2026.09.md`・`corpus/pins-v2026.11.toml`・
 * `corpus/DISCRIMINANT-v2026.11.md`・`docs/validation.md`。v0.9.6・v1.0.0a1・v1.0.2a2 で同じ値。
 * v1.1.2 の grift me の参考値の行（A群 n=18・中央値 24%、117件）も同じ値
 * 傾向の目安の検証は `docs/adr/ADR-0007-work-patterns.md:54,56`（v1.0.0a1 から）
 */
export const validationFacts = {
  repoCount: 117,
  testCochangeCount: 68,
  failureCount: 0,
  groups: {
    A: { repoCount: 22 },
    B: { repoCount: 15 },
    C: { repoCount: 44 },
    D: { repoCount: 36 },
  },
  rounds: {
    initial: { repoCount: 47, failureCount: 0, groupCounts: { A: 22, B: 7, C: 11, D: 7 } },
    additional: { repoCount: 70, failureCount: 0, groupCounts: { B: 8, C: 33, D: 29 } },
  },
  comparisons: {
    aVsD: { aMedian: 0.2379, dMedian: 0.0718, aCount: 18, dCount: 18, cliffsDelta: 0.9198 },
    aVsC: { aCount: 18, cCount: 21, cMedian: 0.0769, cliffsDelta: 0.291 },
  },
  patternStudy: {
    repoCount: 29,
    languages: { Python: 9, Go: 7, JavaScript: 7, Rust: 6 },
    personRepoCount: 238,
  },
} as const;

export function formatValidationPercentage(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`;
}

const { repoCount, failureCount, groups, comparisons, patternStudy } = validationFacts;
const { aMedian, dMedian, aCount, cliffsDelta } = comparisons.aVsD;
const validationGroups = `検証の文化がある${groups.A.repoCount}・個人の代表作${groups.B.repoCount}・AIを多く使った${groups.C.repoCount}・テンプレートなどテストの無い${groups.D.repoCount}`;
const validationAMedian = formatValidationPercentage(aMedian);
const validationDMedian = formatValidationPercentage(dMedian);
const validationCMedian = formatValidationPercentage(comparisons.aVsC.cMedian);
const validationDelta = cliffsDelta.toFixed(2);
const validationAudit = '社内での測定で、第三者による監査は受けていません。';
const patternStudyLanguages = Object.entries(patternStudy.languages)
  .map(([language, count]) => `${language} ${count}`)
  .join('・');
const patternStudyRepos = `見られる傾向の目安は、公開OSS${patternStudy.repoCount}本（${patternStudyLanguages}）`;
// 1 文に詰めず、「決めた」と「確かめた」を別の文にする（敬体は ました、常体は た で閉じる）
const patternStudyMeasure = `1つのリポジトリで20件以上書いた人×リポジトリ${patternStudy.personRepoCount}件を測って決め`;
const patternStudyCheck = 'あわせて、どの傾向も半分以下にしか出ないことを確かめ';
const patternStudyText = `${patternStudyRepos}で、${patternStudyMeasure}ました。${patternStudyCheck}ました。`;

export const validationText = {
  card: `性格の違う公開リポジトリ${repoCount}件（${validationGroups}）で、処理に失敗したものは${failureCount}件でした。テスト併修率を計測できたのは${validationFacts.testCochangeCount}件です。テスト併修率の中央値は、検証の文化がある群で${validationAMedian}、テンプレートなどの群で${validationDMedian}でした。率を出せる${aCount}件ずつで比べて、区別できました。一方、AIを多く使った群との差は基準に届かず、その結果もそのまま公開しています。${patternStudyText}${validationAudit}`,
  faq: `公開リポジトリ${repoCount}件（検証用データ v2026.11）で指標を検証し、区別できた比較と、まだ区別できていない比較の両方をGitHubで公開しています。内訳は、${validationGroups}で、処理に失敗したものは${failureCount}件でした。テスト併修率を計測できたのは${validationFacts.testCochangeCount}件です。テスト併修率の中央値は、検証の文化がある群で${validationAMedian}、テンプレートなどの群で${validationDMedian}でした。率を出せる${aCount}件ずつで比べ、差の大きさ（Cliff's δ）は${validationDelta}で、区別できました。AIを多く使った群（${comparisons.aVsC.cCount}件）の中央値は${validationCMedian}です。検証の文化がある群との差（δ = ${comparisons.aVsC.cliffsDelta}）は事前の基準に届きませんでした。この指標だけでは両群を区別できません。${patternStudyText}${validationAudit}`,
  llms: `- 検証: 公開${repoCount}リポジトリ（${validationGroups}）で指標を検証し、処理の失敗は${failureCount}件。テスト併修率の計測対象は${validationFacts.testCochangeCount}件。テスト併修率の中央値は検証の文化がある群で${validationAMedian}、テンプレートなどの群で${validationDMedian}（率を出せる${aCount}件ずつ、Cliff's δ は${validationDelta}）で、区別できた。AIを多く使った群（${comparisons.aVsC.cCount}件、中央値${validationCMedian}）との差（δ = ${comparisons.aVsC.cliffsDelta}）は事前の基準に届かなかった。${patternStudyRepos}の、${patternStudyMeasure}た。${patternStudyCheck}た。社内での測定で、第三者による監査は受けていない`,
} as const;

/** TEP が数えるもの 1 つ */
export interface TepObservation {
  /** 本文で使う平易な名前 */
  plain: string;
  /** サイトの用語。平易な名前と同じときは省く */
  site?: string;
  /** 何を数えるか */
  counts: string;
  /** これだけでは分からないこと */
  cannotTell: string;
  /** CLI の出力での名前 */
  cli: string;
  /** CLI の名前の補足（括弧に添える） */
  cliNote?: string;
}

/** 1 つの問いに答える観測のまとまり */
export interface TepObservationGroup {
  /** ページ内リンクの id */
  id: string;
  /** このまとまりが答える問い */
  question: string;
  /** 扱いの補足（合否に使わない、指定したときだけ など） */
  note?: string;
  /** まとまりのどの観測にも当たる「分からないこと」。観測ごとの `cannotTell` が空のとき、まとまりの下に 1 回だけ出す */
  limit?: string;
  observations: readonly TepObservation[];
}

/** 本文での名前。サイトの用語があれば括弧に添える（例: テストも一緒に変えた割合（テスト併修率）） */
export const tepLabel = (item: { plain: string; site?: string }): string =>
  item.site && item.site !== item.plain ? `${item.plain}（${item.site}）` : item.plain;

/** CLI の名前に補足を添えた文字列（llms.txt など、文字だけで出す場所で使う） */
export const tepCliText = (item: { cli: string; cliNote?: string }): string =>
  item.cliNote ? `${item.cli}（${item.cliNote}）` : item.cli;

const patternLimit =
  '能力や役割の評価には使えません。根拠の件数、統計確度、判定条件と確認観点を示します。期間を比べられる項目には直近1年の件数も添えます。統計確度は、数えた件数が100件に満たないと「低」、100件以上なら「中」です。1人に複数出ることも、1つも出ないこともあります。';

export const tepObservationGroups: readonly TepObservationGroup[] = [
  {
    id: 'who',
    question: '誰の変更か',
    observations: [
      {
        plain: '誰の変更かの区別',
        site: '帰属の区別',
        counts: `コミット（変更を記録した1件）ごとに、本人の変更、ほかの人の変更、自動で動くプログラム（bot）の変更、自動で作られたファイルや外から取り込んだコード、コピー元のリポジトリ（fork元）から引き継いだ記録などを、${tepFacts.originClassCount}の分類で分けて数えます。`,
        cannotTell: 'コードの良し悪しは分かりません。',
        cli: 'origin',
        cliNote: `${tepFacts.originClassCount}分類`,
      },
    ],
  },
  {
    id: 'work',
    question: 'どの部分を、どれくらいの大きさで変えたか',
    observations: [
      {
        plain: '変えた部分の区分',
        site: '作業領域',
        counts: `変えたファイルの場所と種類から、画面、サーバー側、データ、基盤、テスト、文書、自動化の設定（CI/CD）、監視、設定ファイル、生成物・外部のコード、そのほかの${tepFacts.surfaceCount}の区分に分けて、区分ごとに変えたコミットの件数を数えます。`,
        cannotTell:
          'ファイルの名前から機械的に分けるので、職種や得意分野を決めるものではありません。',
        cli: 'surface_profile',
      },
      {
        plain: '変更1件の大きさ',
        site: '変更粒度',
        counts: `コミット1件で変えた行数とファイル数を数え、それぞれの真ん中の値（中央値）を出します。どちらにも中央の50%が収まる幅（四分位範囲、IQR）を添えます。数えたコミットが${tepFacts.minCount}件に満たないときは、中央値を出しません。`,
        cannotTell:
          '仕事の難しさや質は分かりません。変更を細かく分けるか、1件にまとめるかという、チームの進め方でも変わります。',
        cli: 'change_granularity',
      },
    ],
  },
  {
    id: 'pace',
    question: 'どんなペースで変えたか',
    observations: [
      {
        plain: '変更のペース',
        site: '変更リズム',
        counts: `直近${tepFacts.rhythmWindowDays}日のうち、変更を記録した日が何日あったかを数えます。変更と変更のあいだが何日空いたかも、真ん中の値と長いほうから1割にあたる値で示し、${tepFacts.burstGapDays}日以内の間隔と${tepFacts.longGapDays}日以上の間隔の割合も出します。`,
        cannotTell:
          '労働時間や勤怠、意欲、納期を守ったかは分かりません。毎日小さな変更を記録すれば日数は増え、まとめて記録すれば減ります。',
        cli: 'change_rhythm',
      },
    ],
  },
  {
    id: 'test',
    question: 'テストと一緒に変えたか',
    observations: [
      {
        plain: 'テストも一緒に変えた割合',
        site: 'テスト併修率',
        counts:
          '本番コードを変えたコミットのうち、同じコミットでテストも変えた割合です。Griftはファイル名や場所からテスト・文書・設定を見分け、それ以外を本番コードとして数えます。',
        cannotTell:
          'テストが通ったか、テストやコードの質は分かりません。文書や設計が中心の仕事では、本番コードの変更が少なく、併修率を出せないことがあります。',
        cli: 'test co-change',
      },
      {
        plain: '本番コードと別にテストを変えた件数',
        site: '単独テスト変更',
        counts: `${standaloneTestDefinition}実装とテストを別のコミットに分けていれば、テスト併修率が0%でもここに件数が出ます。`,
        cannotTell: 'どの機能のためのテストかは分かりません。面談で本人に聞いてください。',
        cli: 'test_only',
      },
      {
        plain: 'テストの付け方',
        site: '検証の形',
        counts:
          'テストを触ったコミットの割合（分母はすべての変更で、単独テスト変更も含みます。テスト併修率とは分母が違います）、テストの種類（単体・結合・E2E・契約）、不具合の修正（fix・revert）のうちテストも一緒に変えたものの割合を出します。',
        cannotTell: 'テストの担当（QA）に向いているかは分かりません。',
        cli: 'verification_profile',
      },
    ],
  },
  {
    id: 'with',
    question: 'どんなリポジトリでどう関わったか',
    observations: [
      {
        plain: 'リポジトリの様子',
        site: 'リポジトリの文脈',
        counts:
          '関わった人の数、いちばん多く変更した人が占める割合（名前は出しません）、取り込み（マージ）の記録の割合、使っている言語、活動の密度など、数値が出たリポジトリの様子を並べます。',
        cannotTell: '個人の能力や、チームの優劣は分かりません。分類であって、序列ではありません。',
        cli: 'context profile',
      },
      {
        plain: '関わり方',
        counts:
          '本人の同意が記録されているときだけ、新しいファイルを作ったコミット、既にあるファイルを直したコミット、取り込み（マージ）のコミット、本人が付けたリリースの印の数などを出します。',
        cannotTell:
          '職種を決めるものではありません。CLIが確かめるのは同意が記録されていることで、同意そのものではありません。',
        cli: 'role_profile',
      },
    ],
  },
  {
    id: 'rework',
    question: '同じファイルをいつ編集したか',
    note: '傾向の記録で、合否には使いません。',
    observations: [
      {
        plain: '修正や取り消しの記録が付いた変更',
        site: `${tepFacts.reworkWindowDays}日内fix更新`,
        counts: `${tepFacts.reworkWindowDays}日以内に触ったファイルを、修正（fix）や取り消し（revert）などの件名で、もう一度変えたコミットの割合です。`,
        cannotTell:
          'バグの件数や品質ではありません。件名の付け方で出方が変わるので、人と比べたり合否に使ったりしません。',
        cli: 'corrective rework',
      },
      {
        plain: '同じファイルを再び編集した割合',
        site: '再編集（磨き直し）',
        counts: `本番のコードの同じファイルに、${tepFacts.reworkWindowDays}日以内にもう一度手を入れたコミットの割合です。`,
        cannotTell: '再編集の理由や不具合の件数は分かりません。',
        cli: 'path retouch',
      },
    ],
  },
  {
    id: 'age',
    question: 'いまのコードはどれくらい新しいか',
    note: '計測を指定したときだけ出します。',
    observations: [
      {
        plain: 'コードの新しさ',
        counts: `いまのコードに残っている行が、書かれてからどれくらい経っているかを、${tepFacts.survivalTauDays}日を目安に重みを付けて平均した値です。1に近いほど、最近書かれた行が多いことを表します。`,
        cannotTell: `${tepFacts.survivalTauDays}日後に残った行の割合や、コードの品質ではありません。リポジトリ全体の値で、一人ひとりの値ではありません。`,
        cli: 'survival',
        cliNote: '--survival を付けたとき',
      },
    ],
  },
  {
    id: 'patterns',
    question: 'どんな行動特性が条件に当てはまったか',
    note: 'grift me は複数の事実を組み合わせたものを[複合観測]、一つの指標に基づくものを[単一観測]、複数のリポジトリにまたがるものを[横断観測]と表示します。',
    limit: patternLimit,
    observations: [
      {
        plain: '領域をテストと一緒に変えること',
        counts: `ある領域（画面・サーバー側など）の変更が${patternFacts.areaMin}件以上で、本人の変更の${patternFacts.areaShare}%以上を占め、そのうちテストも一緒に変えた割合が${patternFacts.areaTestShare}%以上のとき、領域の名前を入れて出します。サーバー側の処理では「[複合観測] サーバー側の処理における同一コミットでのテスト併修」と出ます。`,
        cannotTell: '',
        cli: 'area_with_tests',
      },
      {
        plain: '文書の手入れ',
        counts: `文書だけの変更が${patternFacts.docsMin}件以上で、本人の変更の${patternFacts.docsShare}%以上を占め、文書を直した月が${patternFacts.docsMonths}か月以上のとき、「[複合観測] 継続的な文書整備」と出します。`,
        cannotTell: '',
        cli: 'docs_steward',
      },
      {
        plain: '期間を区切った実装',
        counts: `本番のコードの変更が${patternFacts.sprintMin}件以上で、その${patternFacts.sprintShare}%以上がいちばん密な${patternFacts.sprintWindowDays}日に集まっているとき、「[複合観測] 短期集中の本番変更」と出します。`,
        cannotTell: '',
        cli: 'sprint',
      },
      {
        plain: '定期的な手入れ',
        counts: `変更が${patternFacts.steadyMin}件以上、最初と最後が${patternFacts.steadySpanMonths}か月以上離れ、その間の月の${patternFacts.steadyActiveShare}%以上で変更しているとき、「[複合観測] 長期・定期的な継続保守」と出します。`,
        cannotTell: '',
        cli: 'steady_maintenance',
      },
      {
        plain: '変更の統合',
        counts: `取り込み（マージ）が${patternFacts.mergeMin}回以上で、本人のコミットの3分の1以上のとき、「[複合観測] 変更統合（merge）中心の関与」と出します。取り込みがgitに残らない進め方のリポジトリでは、「未判定」と出します。`,
        cannotTell: 'レビューの中身はgitに残らないので、レビューの仕方は面談で聞きます。',
        cli: 'integrator',
      },
    ],
  },
];

/** 項目ごとの並びの 5 通り（サイトの用語のまま使う） */
export interface TepComparison {
  site: string;
  meaning: string;
  cli: string;
}

export const tepComparisons: readonly TepComparison[] = [
  {
    site: '重なり',
    meaning: '記録が案件の求める項目や範囲と重なっている',
    cli: 'overlap',
  },
  {
    site: '範囲外',
    meaning: '記録の値が案件の書いた範囲の外にある。能力が足りないという意味ではない',
    cli: 'outside_declared_range',
  },
  {
    site: '0件',
    meaning: '数えた範囲で、その項目の記録が0件だった',
    cli: 'observed_zero',
  },
  {
    site: '未観測',
    meaning: '記録が渡されていない、件数が少ないなどで、比べられなかった',
    cli: 'not_observed',
  },
  {
    site: '要求なし',
    meaning: '案件側がその項目を求めていない',
    cli: 'not_declared',
  },
];

/** 並びの言い方（例: 重なり・範囲外・0件・未観測・要求なしの5通り）。FAQ・トップの流れ・llms.txt も使う */
export const tepComparisonSummary = `${tepComparisons.map((item) => item.site).join('・')}の${tepComparisons.length}通り`;

/**
 * レポートに出る文と確認観点（文は grift-cli 0.9.0 から。確認観点は 1.0.2a1 で、問いの文から名詞の形に変わった）。/tep/ の数え方の決まり、FAQ、
 * 案件側の道具（tepAlignmentTools の align）が読む。llms.txt は常体で同じ中身を書いているので、ここを直したら
 * src/pages/llms.txt.ts の「レポートの文と確認観点」の行も直す。
 * 出典: grift-cli v1.1.2 の docs/trait-profile.md（決定表）、README、src/tep_core/trait_sections.py・
 * trait_alignment.py・patterns.py・person_render.py と、架空のリポジトリで実行した出力。
 * - grift me では短い要約を、grift actor では進め方の文・見えないこと・確認観点を出す。grift project は案件のリポジトリの
 *   進め方の文と見えないことを書き、人ごとの数字・関わり方・確認観点は出さない（person=False）。grift align は
 *   並びの表に確認観点を添え、進め方の文は出さない
 * - 文と確認観点は Markdown にだけ出て、JSON には入らない。Markdown は検算の対象外（LIMIT_NOTES の verify）
 * - 人についての文と確認観点は、本人が名乗った identity（attribution_state = claimed）に同意の記録
 *   （consent = recorded-explicit-consent）があるときだけ出る。それ以外は出していない理由を 1 文で書く。
 *   CLI が確かめるのは記録で、同意そのものではない（上の「関わり方」と同じ）
 * - --all・--top の一覧には文も理由も出ない
 * - grift align の確認観点も同じ条件（subject.actor_consent）。並びの表はふつう出るが、actor の記録が
 *   浅い clone のときは表も確認観点も出さない
 */
export const tepReportOpening = {
  body: 'grift me は作業領域やテストの件数を要約します。条件に合う行動特性があるときは、根拠や統計確度、面談や振り返りでの確認観点も読めます。grift actor は変更のペースやテストの付け方を、件数と期間を添えて説明します。続けて、この記録では見えないことを書き、面談で確認したいことを「確認観点」として並べます。grift project は案件のリポジトリの進め方を同じ決まりで書き、人ごとの数字と関わり方は出しません。grift align は要求と記録の並びに、面談で確認したいことを確認観点として添えます。文と確認観点は公開した決定表で数字から選び、AIは使いません。検算に使うデータ（JSON）には入れないので、grift verify で確かめられるのは、文の元になった数字のほうです。',
  consent:
    '人についての文と確認観点は、本人が名乗ったIDに同意の記録があるときだけ出します。それ以外は、出していない理由を1文で書きます。複数の人をまとめて出す一覧には、文を出しません。',
  alignQuestions:
    '本人が名乗ったIDに同意の記録があるときだけ、面談で確認したいことを確認観点として添えます。',
} as const;

/** 案件の要求と記録を並べるときの道具 */
export interface TepAlignmentTool {
  /** 手順と結びつけるための id */
  id: 'project' | 'align' | 'team';
  plain: string;
  site: string;
  description: string;
  /** 手順に添えるコマンド */
  command: string;
  cli: string;
  cliNote?: string;
}

export const tepAlignmentTools: readonly TepAlignmentTool[] = [
  {
    id: 'project',
    plain: '案件側が書き出す要求',
    site: '案件側の宣言',
    description:
      '案件で求める作業の区分、テストの種類、変更のペースなどを、案件側が項目ごとに書き出します。書かなかった項目は「要求なし」として扱い、0や不足にはなりません。',
    command: 'grift project',
    cli: 'grift project',
    cliNote: 'project-v1',
  },
  {
    id: 'align',
    plain: '項目ごとの並び',
    site: '軸ごとの並び',
    description: `案件側の要求と候補者の記録を項目ごとに並べ、${tepComparisonSummary}で示します。総合点・順位・合否・推薦は計算しません。${tepReportOpening.alignQuestions}`,
    command: 'grift align',
    cli: 'grift align',
    cliNote: 'alignment-v1',
  },
  {
    id: 'team',
    plain: 'チームで見るとき',
    site: 'チーム単位の充足',
    description: `要求を満たす人数だけを出し、一人ひとりの数値は出しません。${tepFacts.minTeamSize}人未満のチームでは集計しません。${tepFacts.minTeamSize - 1}人だと、誰が満たしていないかが分かってしまうためです。`,
    command: 'grift align --team',
    cli: 'grift align --team',
  },
];

/** id で道具を引く（並び順に頼らない） */
export const tepAlignmentTool = (id: TepAlignmentTool['id']): TepAlignmentTool => {
  const tool = tepAlignmentTools.find((item) => item.id === id);
  if (!tool) throw new Error(`tepAlignmentTools has no item with id "${id}"`);
  return tool;
};

/** 用語の対応表の 1 行 */
export interface TepTerm {
  plain: string;
  site: string;
  cli: string;
  cliNote?: string;
}

export const disclosureTerms = {
  viewpoints: {
    plain: '面談や振り返りで確かめたいこと',
    site: '確認観点',
    cli: 'grift me',
    cliNote: 'メニューの [1]',
  },
  withheld: {
    plain: '共有しないと決めた項目',
    site: '開示範囲外',
    cli: 'withheld_by_disclosure_level',
  },
  contribution: {
    plain: '本人の選択で提供する集計値',
    site: '匿名統計',
    cli: 'tep-contribution-v2',
  },
  feedback: {
    plain: '本人の実感との一致を3択で回答',
    site: '任意の回答',
    cli: 'observation_match',
  },
} as const;

/**
 * 用語の対応表（このページの言い方・サイトの用語・CLI の出力での名前）。/tep/ の表と llms.txt の表が読む。
 * 観測と並びの道具の行は上の一覧から作るので、言い換えを変えるときは上だけを直す。
 */
export const tepTerms: readonly TepTerm[] = [
  {
    plain: 'git履歴から数えた値',
    site: '検査値',
    cli: 'observed value',
    cliNote: 'kind: observed の value と unit',
  },
  ...tepObservationGroups.flatMap((group) =>
    group.observations.map((item) => ({
      plain: item.plain,
      site: item.site ?? item.plain,
      cli: item.cli,
      cliNote: item.cliNote,
    }))
  ),
  ...tepAlignmentTools.map((tool) => ({
    plain: tool.plain,
    site: tool.site,
    cli: tool.cli,
    cliNote: tool.cliNote,
  })),
  ...Object.values(disclosureTerms),
  {
    plain: '数えられなかったもの',
    site: '未観測',
    cli: 'not_observed',
    cliNote: '理由のコード付き',
  },
  {
    plain: 'git履歴から確かめられる事実を取り出す方法',
    site: 'TEP',
    cli: 'Technical Evidence Pipeline',
  },
];
