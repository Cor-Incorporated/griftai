import { DOCUMENT_REQUEST_ID } from '@/config/document-request';
import { type DefiniteSinkAcceptance, parseNotifySinkResponse } from './notifyContract';

/** 社内 sink（Slack / メールキュー）へ渡す JSON。実送信は sink 側。 */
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
  }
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

/** 非 2xx は確定的な非受諾。2xx は sink 応答を解析（v1 契約 or legacy/none）。 */
export async function postDocumentRequestNotification(
  body: DocumentRequestNotifyBody,
  config: DocumentRequestNotifyConfig
): Promise<DefiniteSinkAcceptance> {
  const url = config.url.trim();
  if (!url) throw new Error('notify_url_missing');

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    accept: 'application/json',
    'x-grift-idempotency-key': body.receipt_id,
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
  const text = await res.text();
  const parsed = parseNotifySinkResponse(body.receipt_id, text);
  return {
    acceptance: 'definite',
    contract: parsed.contract,
    outcome: parsed.outcome,
    idempotencyKey: body.receipt_id,
  };
}
