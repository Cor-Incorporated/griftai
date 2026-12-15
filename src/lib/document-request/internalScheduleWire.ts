import { DOCUMENT_REQUEST_ID } from '@/config/document-request';
import { parseInternalScheduleAck } from './internalScheduleAck';

export const INTERNAL_WIRE_CONTRACT = 'grift-document-request-internal-schedule-v1' as const;
export const INTERNAL_NOTIFY_TIMEOUT_MS = 15_000;

export type InternalScheduleWireBody = {
  contract: typeof INTERNAL_WIRE_CONTRACT;
  receipt_id: string;
  document_id: string;
  locale: 'ja';
  entry_path: '/contact/';
  lane: 'production-internal';
};

const FORBIDDEN_WIRE_KEYS = ['contact', 'name', 'email', 'company', 'requester'] as const;

export function buildInternalScheduleWireBody(receiptId: string): InternalScheduleWireBody {
  return {
    contract: INTERNAL_WIRE_CONTRACT,
    receipt_id: receiptId,
    document_id: DOCUMENT_REQUEST_ID,
    locale: 'ja',
    entry_path: '/contact/',
    lane: 'production-internal',
  };
}

export function assertInternalWireHasNoPii(body: Record<string, unknown>): void {
  for (const key of FORBIDDEN_WIRE_KEYS) {
    if (key in body) throw new Error('internal_wire_forbidden_field');
  }
  if (body.type === 'document_request' && 'contact' in body) {
    throw new Error('internal_wire_forbidden_field');
  }
}

export type InternalSchedulePostConfig = {
  url: string;
  secret: string;
  fetchImpl: typeof fetch;
  timeoutMs?: number;
};

export async function postInternalScheduleWire(
  body: InternalScheduleWireBody,
  config: InternalSchedulePostConfig
): Promise<void> {
  assertInternalWireHasNoPii(body as unknown as Record<string, unknown>);
  const url = config.url.trim();
  if (!url) throw new Error('internal_notify_url_missing');
  if (url.includes('hooks.slack.com')) throw new Error('internal_notify_forbidden_host');

  const headers: Record<string, string> = {
    'content-type': 'application/json',
    accept: 'application/json',
    'x-grift-idempotency-key': body.receipt_id,
    'x-document-request-internal-schedule-secret': config.secret,
  };

  const timeoutMs = config.timeoutMs ?? INTERNAL_NOTIFY_TIMEOUT_MS;
  const res = await config.fetchImpl(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (res.status >= 500) throw new Error(`internal_notify_http_${res.status}`);
  if (res.status >= 400) throw new Error(`internal_notify_http_${res.status}`);
  const text = await res.text();
  parseInternalScheduleAck(body.receipt_id, text);
}
