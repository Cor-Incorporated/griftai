import { griftCliDeck } from './documents';

/** 顧客向け CLI 紹介資料の請求種別（投資家版は対象外）。 */
export const DOCUMENT_REQUEST_ID = 'grift-cli-overview';

export const DOCUMENT_REQUEST_PDF_HREF = griftCliDeck.href;

export const DOCUMENT_REQUEST_CONSENT_VERSION = 'document-request-1';

/** 配布 PDF の版はサイト設定側のメタと別管理。未確定のときは空。 */
export const DOCUMENT_REQUEST_VERSION = '';

/** フォームを載せる固定パス（末尾スラッシュ）。 */
export const DOCUMENT_REQUEST_ENTRY_PATHS: readonly string[] = [
  '/',
  '/contact/',
  '/pricing/',
  '/faq/',
  '/tep/',
  '/ai-estimate-automation/',
  '/ai-tool-requirement-definition/',
  '/automation-ai-develop-estimate/',
  '/automation-tool-requirement/',
  '/basis-estimate-automation/',
  '/cost-ai-develop-estimate/',
  '/create-estimate-automation/',
  '/market-price-ai-develop/',
  '/requirement-definition-ai/',
  '/tool-upstream-process-ai/',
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
