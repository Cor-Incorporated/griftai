/**
 * 言語の決まり（docs/adr/ADR-0009-bilingual-site.md）。
 *
 * - 日本語はルート直下、英語は `/en/`。日本語の URL は変えない。
 * - 正本は日本語。英語があるページは LOCALIZED_PATHS に書く。hreflang、言語の切り替え、サイトマップは
 *   この一覧から作るので、英語のページを足したらここにも足す。
 */
export const LOCALES = ['ja', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ja';

/** 日本語と英語の両方があるページ（日本語側の path）。 */
export const LOCALIZED_PATHS: readonly string[] = [
  '/',
  '/tep/',
  '/pricing/',
  '/faq/',
  '/contact/',
  '/materials/',
  '/column/',
  '/column/story-recommendation-reason/',
  '/column/story-java-5-years/',
  '/column/story-ai-activity/',
  '/column/story-score-cutoff/',
  '/column/story-inhouse-hiring-interview/',
  '/privacy/',
  '/terms/',
];

const EN_PREFIX = '/en';

const withTrailingSlash = (path: string): string => (path.endsWith('/') ? path : `${path}/`);

/** URL の path から言語を決める。`/en` と `/en/…` だけが英語。 */
export function localeOfPath(pathname: string): Locale {
  return pathname === EN_PREFIX || pathname.startsWith(`${EN_PREFIX}/`) ? 'en' : 'ja';
}

export const getCurrentLocale = (url: URL): Locale => localeOfPath(url.pathname);

/** 英語の path から `/en` を外し、日本語側の path にする。 */
export function basePath(pathname: string): string {
  const path = localeOfPath(pathname) === 'en' ? pathname.slice(EN_PREFIX.length) : pathname;
  return withTrailingSlash(path || '/');
}

/**
 * サイト内の path（`#` 付きも可）を、その言語の path にする。
 * 英語のページが無い path は、日本語の path のまま返す。
 */
export function getLocalizedUrl(href: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE || !href.startsWith('/')) return href;
  const [path = '/', hash] = href.split('#');
  if (!LOCALIZED_PATHS.includes(withTrailingSlash(path))) return href;
  return `${EN_PREFIX}${withTrailingSlash(path)}${hash ? `#${hash}` : ''}`;
}

/** 両方の言語があるページだけ、言語ごとの path を返す。片方だけのページは null。 */
export function getAlternates(pathname: string): Record<Locale, string> | null {
  const base = basePath(pathname);
  if (!LOCALIZED_PATHS.includes(base)) return null;
  return { ja: base, en: getLocalizedUrl(base, 'en') };
}

/** 言語の切り替えの行き先。反対の言語の同じページへ、無ければその言語のトップへ。 */
export function getSwitchUrl(pathname: string, target: Locale): string {
  return getAlternates(pathname)?.[target] ?? getLocalizedUrl('/', target);
}
