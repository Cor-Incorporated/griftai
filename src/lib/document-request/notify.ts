import { DOCUMENT_REQUEST_ID } from '@/config/document-request';

/** 社内 relay（Slack / メールキュー）へ渡す JSON。実送信は relay 側。 */
export interface DocumentRequestNotifyBody {
  type: 'document_request';
  receipt_id: string;
  document_id: string;
  locale: string;
  entry_path: string;
  contact: {
    name: string;
    email: string;
    company: string;
  };
}

export interface DocumentRequestNotifyConfig {
  url: string;
  secret?: string;
  fetchImpl?: typeof fetch;
}

export function buildDocumentRequestNotifyBody(
  receiptId: string,
  submission: {
    name: string;
    email: string;
    company: string;
    locale: string;
    entryPath: string;
  },
): DocumentRequestNotifyBody {
  return {
    type: 'document_request',
    receipt_id: receiptId,
    document_id: DOCUMENT_REQUEST_ID,
    locale: submission.locale,
    entry_path: submission.entryPath,
    contact: {
      name: submission.name,
      email: submission.email,
      company: submission.company,
    },
  };
}

/** HTTP 2xx を受け取るまで成功とみなさない（モックカウンタだけでは queued にしない）。 */
export async function postDocumentRequestNotification(
  body: DocumentRequestNotifyBody,
  config: DocumentRequestNotifyConfig,
): Promise<void> {
  const url = config.url.trim();
  if (!url) throw new Error('notify_url_missing');

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    accept: 'application/json',
  };
  const secret = config.secret?.trim();
  if (secret) headers['x-document-request-notify-secret'] = secret;

  const fetchFn = config.fetchImpl ?? fetch;
  const res = await fetchFn(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`notify_http_${res.status}`);
  }
}