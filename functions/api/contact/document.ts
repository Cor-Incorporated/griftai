import { documentRequestCopy } from '../../../src/config/document-request-copy';
import {
  DOCUMENT_DOWNLOAD_HEADERS,
  openDocumentDownload,
  type DocumentLinkEnv,
} from '../../../src/lib/document-request/link';
import { messagePage } from '../../../src/lib/document-request/page';

/** 鍵のついた URL から PDF を渡す。渡せないときは、もう一度の入力へ案内する。 */
export async function onRequestGet(context: {
  request: Request;
  env: DocumentLinkEnv;
}): Promise<Response> {
  const key = new URL(context.request.url).searchParams.get('t') ?? '';
  const download = await openDocumentDownload(context.env, key, Math.floor(Date.now() / 1000));
  if (download.ok) return download.response;
  if (download.reason === 'unavailable') console.error('document-request:download_unavailable');
  const copy = documentRequestCopy(download.locale);
  return messagePage({
    locale: download.locale,
    message: download.reason === 'unavailable' ? copy.msgUnavailable : copy.msgExpired,
    status: { invalid: 404, expired: 410, unavailable: 503 }[download.reason],
    headers: DOCUMENT_DOWNLOAD_HEADERS,
  });
}
