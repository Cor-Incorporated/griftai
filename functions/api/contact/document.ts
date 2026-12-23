import { documentRequestCopy } from '../../../src/config/document-request-copy';
import {
  DOCUMENT_DOWNLOAD_HEADERS,
  openDocumentDownload,
  type DocumentLinkEnv,
} from '../../../src/lib/document-request/link';
import { messagePage } from '../../../src/lib/document-request/page';

interface Context {
  request: Request;
  env: DocumentLinkEnv;
}

/** 鍵のついた URL から PDF を渡す。渡せないときは、もう一度の入力へ案内する。 */
async function respond(context: Context, method: 'GET' | 'POST'): Promise<Response> {
  const key = new URL(context.request.url).searchParams.get('t') ?? '';
  const download = await openDocumentDownload(
    context.env,
    key,
    Math.floor(Date.now() / 1000),
    method
  );
  if (download.ok === 'confirm') {
    return messagePage({
      locale: download.locale,
      message: documentRequestCopy(download.locale).confirmLead,
      status: 200,
      headers: DOCUMENT_DOWNLOAD_HEADERS,
      confirm: true,
    });
  }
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

export const onRequestGet = (context: Context): Promise<Response> => respond(context, 'GET');

/** メールのリンクの確認ページのボタン。送信元を伏せたページからの送信なので、Origin は null で届く。 */
export const onRequestPost = (context: Context): Promise<Response> => respond(context, 'POST');
