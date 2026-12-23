/** 顧客向け CLI 紹介資料の請求種別（投資家版は対象外）。 */
export const DOCUMENT_REQUEST_ID = 'grift-cli-overview';

/** 言語ごとの資料。非公開の R2 のキーは documents/<slug>/current.pdf（src/lib/document-request/link.ts）。 */
export const PRODUCT_GUIDE_SLUGS = {
  ja: 'grift-product-guide-ja',
  en: 'grift-product-guide-en',
} as const;
export type ProductGuideSlug = (typeof PRODUCT_GUIDE_SLUGS)[keyof typeof PRODUCT_GUIDE_SLUGS];

/** 受付のあとに、期限つきの鍵（?t=）を付けて開く URL。 */
export const DOCUMENT_DOWNLOAD_PATH = '/api/contact/document';

export const DOCUMENT_REQUEST_CONSENT_VERSION = 'document-request-1';

/** 配布 PDF の版はサイト設定側のメタと別管理。未確定のときは空。 */
export const DOCUMENT_REQUEST_VERSION = '';

/** フォームを載せる固定パス（末尾スラッシュ）。 */
export const DOCUMENT_REQUEST_ENTRY_PATHS: readonly string[] = [
  '/',
  '/contact/',
  '/materials/',
  '/pricing/',
  '/faq/',
  '/tep/',
  '/en/',
  '/en/contact/',
  '/en/materials/',
  '/en/pricing/',
  '/en/faq/',
  '/en/tep/',
];

/** 記事・コラムなど動的ルート（`/prefix/slug/`）。 */
export const DOCUMENT_REQUEST_ENTRY_PREFIXES: readonly string[] = [
  '/column/',
  '/articles/',
  '/news/',
];

export function normalizeEntryPath(path: string): string {
  if (!path) return '';
  return path.endsWith('/') ? path : `${path}/`;
}

export function isDocumentRequestEntryPath(path: string): boolean {
  const here = normalizeEntryPath(path);
  if ((DOCUMENT_REQUEST_ENTRY_PATHS as readonly string[]).includes(here)) return true;
  return DOCUMENT_REQUEST_ENTRY_PREFIXES.some(
    (prefix) => here.startsWith(prefix) && here.length > prefix.length
  );
}
