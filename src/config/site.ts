/**
 * Site Configuration
 *
 * @description
 * Core site metadata and branding settings.
 * These values can be customized via environment variables or by editing the defaults below.
 */

import type { LegalConfig, SocialLinks } from '../lib/types';
import { corCta } from '../lib/cor-cta';

/** Site name displayed in header, footer, and meta tags */
export const name = import.meta.env?.SITE_NAME || 'Grift';

/** Site description for SEO and meta tags */
export const description =
  import.meta.env?.SITE_DESCRIPTION ||
  'Griftは、エンジニアのGit履歴から変更の件数や期間などの「確かめられる事実」を取り出すOSSのツールです。人材紹介会社・SESの営業や自社開発企業の採用担当は、本人が選んで共有した記録をもとに面談で質問し、確かめた経験を推薦文に添えられます。点数や順位は付けません。';

/** Production URL of your site (used for sitemap, RSS, canonical URLs) */
export const url = import.meta.env?.SITE_URL || 'https://griftai.org';

/** Author name for meta tags and copyright */
export const author = import.meta.env?.SITE_AUTHOR || 'Cor.株式会社';

/** Path to logo file (relative to /public) */
export const logo = '/grift-mark.jpg';

/** Path to Open Graph image (relative to /public). PNG 版を既定にする
 * （SVG 版 /grift-og.svg は og:image 非対応のクローラ向けフォールバックとして残置） */
export const ogImage = '/grift-og.png';

/** Social media links */
export const social: SocialLinks = {
  twitter: 'https://x.com/cor_terisuke',
  github: 'https://github.com/Cor-Incorporated',
};

const cliVersion = '1.1.2';
const pypi = 'https://pypi.org/project/grift-cli/';

/**
 * Grift CLI（OSS）の公開情報。LP・FAQ・構造化データ・llms.txt の共通の出典。
 * 版を上げたら version / releasedOn を PyPI の公開日（JST）に合わせて更新する。
 * 正式版は版を固定せずに案内する。数え方の定義版は tests/fixtures/grift-me-sample/me.md.txt でも照合する。
 */
export const griftCli = {
  github: 'https://github.com/Cor-Incorporated/grift-cli',
  pypi,
  releaseUrl: `${pypi}${cliVersion}/`,
  norms: 'https://github.com/Cor-Incorporated/grift-cli/blob/main/docs/norms.md',
  metricsGuide: 'https://github.com/Cor-Incorporated/grift-cli/blob/main/docs/metrics-guide.md',
  validation: 'https://github.com/Cor-Incorporated/grift-cli/blob/main/docs/validation.md',
  packageName: 'grift-cli',
  installCommand: 'uv tool install grift-cli',
  firstRunCommand: 'grift me',
  versionCommand: 'grift --version',
  fullCommand: 'grift me --full',
  outputCommand: 'grift output --save',
  dryRunCommand: 'grift contribute --dry-run',
  verifyCommand: 'grift verify report.json',
  /** インストールも PATH の設定もせずに、1回だけ試すとき */
  tryCommand: 'uvx --from grift-cli grift me',
  /** 複数のリポジトリをまとめて振り返るとき（親のフォルダを渡す） */
  multiRepoCommand: 'grift me ~/Developer',
  /** 全プロジェクトの表を CSV に書き出すとき */
  csvCommand: 'grift output --format csv --save',
  /** Windows で、インストールしたあとに grift を見つけられるようにする */
  updateShellCommand: 'uv tool update-shell',
  /** Windows（PowerShell）で uv を入れる */
  windowsUvCommand: 'winget install --id=astral-sh.uv -e',
  version: cliVersion,
  releasedOn: '2026-12-29',
  stage: 'stable',
  releaseNote: `Grift CLI v${cliVersion}（正式版）を2026年12月29日に公開しました。`,
  sampleNote: `架空のリポジトリで Grift CLI v${cliVersion} を実行した結果です。`,
  measurement:
    '計測にAI（LLM）は使いません。入力範囲とコミット、Grift CLIの版、計測の定義と設定をそろえると、同じ数値になります。',
  verification:
    '元のGit履歴と本人の識別ファイルを使い、grift verify で本人用レポート（JSON）の数値を検算できます。文章は検算の対象外です。本人の能力や、誰が作業したかまでは証明できません。',
  dataHandling:
    '通常の計測は手元のPCで行い、Cor.株式会社にデータを自動送信しません。利用者が公開リポジトリの情報取得などを指定した場合は、外部との通信が発生します。',
  menu: '対話端末では、本人の同意後に約15行の要点が出ます。[1] は根拠と確認観点、[2] は比較表の表示と保存（Markdown・CSV・JSON）、[3] は匿名統計の確認と任意の提供、[4] は全文です。[1]・[2]・[4] は最初の集計結果を使います。[3] は選んだリポジトリを別に集計します。',
  anonymize:
    'grift me や grift repo に --anonymize を付けると、リポジトリ名や作者名を連番付きのIDに置き換え、接続先のURLも伏せます。主な公開パッケージの一覧にない依存パッケージは件数だけを残します。MarkdownとJSONの両方に反映し、匿名化したJSONも検算できます。',
  disclosure:
    '--disclosure-level で開示範囲を minimal・standard・full から選べます。指定しない場合は full です。開示しない項目はMarkdownから省き、JSONでは値を「未観測」に置き換え、理由に開示範囲外と記します。',
  contributeDryRun:
    'grift contribute --dry-run で、事前にレポートを作らずに匿名統計を確認できます。指標の割合は10ポイント刻み、件数は「5〜19件」などの範囲で示します。集計対象の人数とコミット数は実数が残ります。コード本文、ファイルパス、元のメールアドレス、実際のリポジトリ名とURL、作者名を含まないか、5項目の検査結果も表示します。この操作でファイルの保存や送信はしません。統計を提供するか、実感に合うかを3択で答えるかは、それぞれ本人が決めます。',
  license: 'MIT',
  pythonRequires: '3.11以上',
} as const;

/** Grift の思想を書いた代表・寺田康佑の記事。トップ・ストーリー・フッター・llms.txt が参照する。 */
export const griftArticles = [
  {
    platform: 'Qiita',
    url: 'https://qiita.com/terisuke/items/c6bb68b3af0db3d43bb1',
    title: 'Git履歴を技量スコアにせず、検算できるCLIを作った',
    author: '寺田康佑',
  },
  {
    platform: 'note',
    url: 'https://note.com/cor_instrument/n/nd58ba0955317',
    title: 'AI時代のプロジェクトをどう評価するのか',
    author: '寺田康佑',
  },
] as const;

/**
 * LP に載せている情報の基準日。内容を更新したら合わせて更新する。
 * griftCli.releasedOn より前にしない（tests/unit/content-as-of.test.ts が検査する）。
 */
export const contentAsOf = '2026-12-29';

/**
 * Legal configuration for privacy policy and terms pages.
 * lastUpdated は /terms の「最終更新日」と、利用規約の附則 1 の適用日の出典。/privacy は privacyLastUpdated を使う。
 * 2026-10 の改訂（顧問弁護士の確認を反映。planning/blueprint-docs/08-legal-revision-2026-10-review.md）の
 * 公開予定日を入れている。公開がずれたら、本番に出す日に合わせて直す。
 */
export const legal: LegalConfig = {
  privacyEmail: corCta.griftTrial('grift-legal-privacy'),
  legalEmail: corCta.griftTrial('grift-legal-terms'),
  lastUpdated: '2026-11-07',
  // 資料請求の追加（2026-12 の改定）。公開がずれたら、本番に出す日に合わせて直す。
  privacyLastUpdated: '2026-12-23',
};
