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
  'Griftは、エンジニアのGit履歴から変更の件数や期間などの「確かめられる事実」を取り出すOSSのツールです。人材紹介会社・SESの営業や自社開発企業の採用担当は、本人が共有した記録をもとに面談で確認したいことを整理できます。点数や順位は付けません。';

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

const cliVersion = '1.1.1';
const pypi = 'https://pypi.org/project/grift-cli/';

/**
 * Grift CLI（OSS）の公開情報。LP・FAQ・構造化データ・llms.txt の共通の出典。
 * 版を上げたら version / releasedOn を PyPI の公開日（JST）に合わせて更新する。
 * v1.1.1 から正式版。版を指定しない `uv tool install grift-cli` で、この版が入る（PyPI で 2026-12-27 に確かめた）。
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
  /** インストールも PATH の設定もせずに、1回だけ試すとき */
  tryCommand: 'uvx --from grift-cli grift me',
  /** 複数のリポジトリをまとめて振り返るとき（親のフォルダを渡す） */
  multiRepoCommand: 'grift me ~/Developer',
  /** 全プロジェクトの表を CSV に書き出すとき */
  csvCommand: 'grift output ~/Developer --format csv -o projects.csv',
  /** Windows で、インストールしたあとに grift を見つけられるようにする */
  updateShellCommand: 'uv tool update-shell',
  /** Windows（PowerShell）で uv を入れる */
  windowsUvCommand: 'winget install --id=astral-sh.uv -e',
  version: cliVersion,
  releasedOn: '2026-12-27',
  stage: 'stable',
  releaseNote: `v${cliVersion}（2026年12月27日公開）は正式版です。版を指定せずにインストールすると、この版が入ります。`,
  sampleNote: `v${cliVersion} をサンプルリポジトリで実行した結果です。`,
  measurement:
    '計測にAI（LLM）は使いません。入力範囲とコミット、Grift CLIの版、計測の定義と設定をそろえると、同じ数値になります。',
  verification:
    'grift verify でレポートの数値を検算できます。面談用の文章や本人の能力は検算の対象に含みません。',
  dataHandling:
    '通常の計測は手元のPCで行い、Cor.株式会社にデータを自動送信しません。利用者が公開リポジトリの情報取得などを指定した場合は、外部との通信が発生します。',
  // 次の 3 つは v1.1.1 を架空のリポジトリで実行して確かめた（2026-12-27。--anonymize と --disclosure-level minimal の後も grift verify は VERIFIED）。
  anonymize:
    'grift me や grift repo に --anonymize を付けると、リポジトリ名、作者名、主要な公開パッケージの一覧にない依存パッケージの名前を、連番や件数に置き換えます。読むためのレポート（Markdown）と検算用のデータ（JSON）の両方に効き、置き換えたあとも grift verify で検算できます。',
  disclosure:
    '--disclosure-level で、出す項目の範囲を minimal・standard・full から選べます。指定しなければ full で、すべて出します。出さないと決めた項目は、JSONでも値を消し、開示の範囲外という理由を付けて「未観測」に置き換えます。',
  contributeDryRun:
    'grift contribute は、計測結果を検証用のデータとして提出するときのコマンドです。--dry-run を付けると、提出する内容の全文と、コードの本文、ファイルの場所、メールアドレス、リポジトリ名、作者名が入っていないかの確認結果を画面に出します。このとき、ファイルへの書き出しも送信もしません。',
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
export const contentAsOf = '2026-12-27';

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
