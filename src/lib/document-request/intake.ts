import {
  DOCUMENT_REQUEST_CONSENT_VERSION,
  DOCUMENT_REQUEST_ID,
  DOCUMENT_REQUEST_VERSION,
} from '@/config/document-request';

export interface DocumentRequestPayload {
  name: string;
  email: string;
  company?: string;
  locale?: string;
  consent?: string | boolean;
  website?: string;
  formToken?: string;
  pagePath?: string;
  documentId?: string;
}

export interface DocumentRequestResult {
  ok: true;
  status: 'stored';
  delivered: false;
  duplicate: boolean;
  notification: 'queued' | 'pending';
  receiptId: string;
}

interface StoredRow {
  receiptId: string;
  idempotencyKey: string;
}

const store = new Map<string, StoredRow>();

export const mockNotificationLedger = {
  enqueued: 0,
  receiptIds: [] as string[],
};

const pendingNotificationReceipts = new Set<string>();

export function resetDocumentRequestIntakeForTests(): void {
  store.clear();
  mockNotificationLedger.enqueued = 0;
  mockNotificationLedger.receiptIds.length = 0;
  pendingNotificationReceipts.clear();
}

/** 模擬通知が一度失敗した受付だけを再送（二重送信しない）。 */
export function retryMockNotification(receiptId: string): 'queued' | 'missing' | 'already' {
  if (!receiptId || !pendingNotificationReceipts.has(receiptId)) return 'missing';
  if (mockNotificationLedger.receiptIds.includes(receiptId)) return 'already';
  delete process.env.DOCUMENT_REQUEST_MOCK_NOTIFY_FAIL;
  enqueueNotification(receiptId);
  pendingNotificationReceipts.delete(receiptId);
  return 'queued';
}

function contentFingerprint(record: {
  name: string;
  email: string;
  company: string;
  locale: string;
  entryPath: string;
}): string {
  return JSON.stringify([
    record.email.toLowerCase(),
    record.name,
    record.company,
    '',
    '',
    '',
    DOCUMENT_REQUEST_ID,
    DOCUMENT_REQUEST_VERSION,
    DOCUMENT_REQUEST_CONSENT_VERSION,
    record.locale,
    record.entryPath,
  ]);
}

async function idempotencyKey(formToken: string, content: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${formToken}|${content}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = [...new Uint8Array(digest)].map((b) => (b + 0x100).toString(16).slice(1)).join('');
  return `doc.t.${hex}`;
}

let receiptSeq = 0;

function newReceiptId(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  receiptSeq += 1;
  return `R-${y}${m}${d}-${String(receiptSeq).padStart(4, '0')}`;
}

function normalizePayload(payload: DocumentRequestPayload): {
  ok: true;
  value: {
    name: string;
    email: string;
    company: string;
    locale: string;
    formToken: string;
    entryPath: string;
  };
} | { ok: false; code: string; honeypot?: boolean } {
  if (payload.website && payload.website.trim()) {
    return { ok: false, code: 'honeypot', honeypot: true };
  }
  const name = (payload.name || '').trim();
  const email = (payload.email || '').trim();
  if (!name) return { ok: false, code: 'name' };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, code: 'email' };
  if (payload.consent !== 'yes' && payload.consent !== true) return { ok: false, code: 'consent' };
  const formToken = (payload.formToken || '').trim();
  if (!/^[0-9a-f]{32}$/.test(formToken)) return { ok: false, code: 'invalid' };
  if ((payload.documentId || DOCUMENT_REQUEST_ID) !== DOCUMENT_REQUEST_ID) return { ok: false, code: 'invalid' };
  return {
    ok: true,
    value: {
      name,
      email,
      company: (payload.company || '').trim(),
      locale: (payload.locale || 'ja').trim() || 'ja',
      formToken,
      entryPath: (payload.pagePath || '').trim(),
    },
  };
}

function shouldFailNotification(): boolean {
  return process.env.DOCUMENT_REQUEST_MOCK_NOTIFY_FAIL === '1';
}

function enqueueNotification(receiptId: string): void {
  if (shouldFailNotification()) throw new Error('mock_notification_failed');
  mockNotificationLedger.enqueued += 1;
  mockNotificationLedger.receiptIds.push(receiptId);
}

export async function acceptDocumentRequest(
  payload: DocumentRequestPayload,
): Promise<DocumentRequestResult | { ok: false; error: string }> {
  const norm = normalizePayload(payload);
  if (!norm.ok) {
    if (norm.honeypot) {
      return {
        ok: true,
        status: 'stored',
        delivered: false,
        duplicate: false,
        notification: 'queued',
        receiptId: '',
      };
    }
    return { ok: false, error: norm.code };
  }

  const content = contentFingerprint(norm.value);
  const key = await idempotencyKey(norm.value.formToken, content);
  const existing = store.get(key);
  if (existing) {
    return {
      ok: true,
      status: 'stored',
      delivered: false,
      duplicate: true,
      notification: 'queued',
      receiptId: existing.receiptId,
    };
  }

  const receiptId = newReceiptId();
  store.set(key, { receiptId, idempotencyKey: key });

  let notification: 'queued' | 'pending' = 'pending';
  try {
    enqueueNotification(receiptId);
    notification = 'queued';
  } catch {
    notification = 'pending';
    pendingNotificationReceipts.add(receiptId);
  }

  return {
    ok: true,
    status: 'stored',
    delivered: false,
    duplicate: false,
    notification,
    receiptId,
  };
}