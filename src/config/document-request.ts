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

/** 2: 資料のリンクをメールで受け取ることと、資料に関する連絡を受けることへの同意を足した（2026-12）。 */
export const DOCUMENT_REQUEST_CONSENT_VERSION = 'document-request-2';

/**
 * ボットの確認（Cloudflare Turnstile）。通った請求にだけ、自動返信のメールを送る。
 * 公開キーは cor-jp.com と同じウィジェットのもので、秘密ではない。登録したホストでだけ動く。
 */
export const TURNSTILE_SITE_KEY = '0x4AAAAAAG9jFa779N5lZQw5';
export const TURNSTILE_HOST = 'griftai.org';
export const TURNSTILE_ACTION = 'document-request';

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
