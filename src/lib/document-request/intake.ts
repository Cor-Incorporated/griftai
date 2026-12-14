import {
  DOCUMENT_REQUEST_CONSENT_VERSION,
  DOCUMENT_REQUEST_ID,
  DOCUMENT_REQUEST_VERSION,
} from '@/config/document-request';
import type { DocumentRequestDatabase } from './database';
import {
  classifyNotificationRetryState,
  type NotificationRetryState,
} from './notificationRetryState';
import { isIdempotentRetryAllowed, isRetryWindowExpired } from './notifyContract';
import {
  buildDocumentRequestNotifyBody,
  postDocumentRequestNotification,
  type DocumentRequestNotifyConfig,
} from './notify';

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

export interface DocumentRequestDeps {
  db: DocumentRequestDatabase;
  notify?: DocumentRequestNotifyConfig | null;
  /** テスト用の現在時刻（ms）。未指定は Date.now() */
  now?: () => number;
}

type NormalizedSubmission = {
  name: string;
  email: string;
  company: string;
  locale: string;
  formToken: string;
  entryPath: string;
};

let testDatabase: DocumentRequestDatabase | null = null;

/**
 * テスト用: deps.db を省略した呼び出しで使う既定 DB を差し替える。
 * 本番（Pages Functions）は env の D1 binding を渡すので null のまま。
 * node:sqlite を持つアダプタは tests/helpers 側からのみ注入する
 * （本番バンドルに Node 依存を持ち込まないための境界）。
 */
export function setDocumentRequestTestDatabase(db: DocumentRequestDatabase | null): void {
  testDatabase = db;
}

type ResolvedDocumentRequestDeps = Required<Pick<DocumentRequestDeps, 'db' | 'notify' | 'now'>>;

function resolveDeps(deps?: Partial<DocumentRequestDeps>): ResolvedDocumentRequestDeps {
  const db = deps?.db ?? testDatabase;
  if (!db) {
    throw new Error('db_unconfigured');
  }
  return {
    db,
    notify: deps?.notify ?? null,
    now: deps?.now ?? (() => Date.now()),
  };
}

function nowSqliteFromDeps(now: () => number): string {
  return new Date(now()).toISOString().slice(0, 19).replace('T', ' ');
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

function newReceiptId(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = [...crypto.getRandomValues(new Uint8Array(2))]
    .map((b) => (b + 0x100).toString(16).padStart(2, '0'))
    .join('');
  return `R-${y}${m}${d}-${rand}`;
}

function normalizePayload(payload: DocumentRequestPayload):
  | {
      ok: true;
      value: NormalizedSubmission;
    }
  | { ok: false; code: string; honeypot?: boolean } {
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
  if ((payload.documentId || DOCUMENT_REQUEST_ID) !== DOCUMENT_REQUEST_ID)
    return { ok: false, code: 'invalid' };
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

async function deliverNotification(
  db: DocumentRequestDatabase,
  receiptId: string,
  submission: NormalizedSubmission,
  notify: DocumentRequestNotifyConfig | null | undefined,
  options: { claim: boolean },
  now: () => number
): Promise<'queued' | 'pending'> {
  const notifyUrl = notify?.url?.trim() ?? '';
  const status = await db.getNotificationStatus(receiptId);
  const meta = await db.getNotificationDeliveryMeta(receiptId);
  const windowStart = meta?.first_post_started_at ?? null;

  if (!notifyUrl) {
    await db.recordNotificationAttemptFailed(receiptId, 'notify_url_missing');
    return 'pending';
  }

  if (status === 'ambiguous' && meta?.sink_contract !== 'v1') {
    return 'pending';
  }

  if (windowStart && isRetryWindowExpired(windowStart, now())) {
    if (status === 'pending') {
      await db.markNotificationWireFailClosed(receiptId, 'retry_window_expired');
    }
    return 'pending';
  }

  const v1AmbiguousRetry = status === 'ambiguous' && meta?.sink_contract === 'v1';
  if (v1AmbiguousRetry) {
    if (!isIdempotentRetryAllowed('v1', windowStart, now())) {
      return 'pending';
    }
  } else if (options.claim) {
    const claimed = await db.tryBeginNotificationDelivery(receiptId);
    if (!claimed) return 'pending';
  }

  if (!windowStart) {
    const stamped = await db.tryStampFirstPostStarted(receiptId, nowSqliteFromDeps(now));
    if (!stamped) {
      const again = await db.getNotificationDeliveryMeta(receiptId);
      if (!again?.first_post_started_at) {
        return 'pending';
      }
      if (isRetryWindowExpired(again.first_post_started_at, now())) {
        await db.markNotificationWireFailClosed(receiptId, 'retry_window_expired');
        return 'pending';
      }
      if (!v1AmbiguousRetry) {
        return 'pending';
      }
    }
  }

  try {
    const body = buildDocumentRequestNotifyBody(receiptId, submission);
    const acceptance = await postDocumentRequestNotification(body, notify!);
    try {
      await db.markNotificationQueued(receiptId);
      return 'queued';
    } catch (commitErr) {
      const message = commitErr instanceof Error ? commitErr.message : 'local_commit_failed';
      await db.markNotificationAmbiguous(receiptId, {
        sinkContract: acceptance.contract === 'v1' ? 'v1' : 'none',
        sinkAckAt: acceptance.contract === 'v1' ? nowSqliteFromDeps(now) : null,
        lastError: message,
      });
      return 'pending';
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'notify_failed';
    await db.markNotificationWireFailClosed(receiptId, message);
    return 'pending';
  }
}

async function duplicateResult(
  db: DocumentRequestDatabase,
  receiptId: string
): Promise<DocumentRequestResult> {
  const status = await db.getNotificationStatus(receiptId);
  return {
    ok: true,
    status: 'stored',
    delivered: false,
    duplicate: true,
    notification: status === 'queued' ? 'queued' : 'pending',
    receiptId,
  };
}

export async function acceptDocumentRequest(
  payload: DocumentRequestPayload,
  deps?: Partial<DocumentRequestDeps>
): Promise<DocumentRequestResult | { ok: false; error: string }> {
  const { db, notify, now } = resolveDeps(deps);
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
  const existing = await db.getIntakeByKey(key);
  if (existing) {
    return duplicateResult(db, existing.receipt_id);
  }

  const receiptId = newReceiptId();
  const insertResult = await db.tryInsertIntake({
    idempotencyKey: key,
    receiptId,
    submissionJson: JSON.stringify(norm.value),
  });

  if (insertResult === 'duplicate') {
    const raced = await db.getIntakeByKey(key);
    if (!raced) throw new Error('duplicate_without_row');
    return duplicateResult(db, raced.receipt_id);
  }

  await db.insertNotificationPending(receiptId);
  const notification = await deliverNotification(
    db,
    receiptId,
    norm.value,
    notify,
    { claim: false },
    now
  );

  return {
    ok: true,
    status: 'stored',
    delivered: false,
    duplicate: false,
    notification,
    receiptId,
  };
}

/** pending の通知だけを再送（claim 付き）。ambiguous は v1 契約＋安全窓内のみ POST 可。 */
export async function retryDocumentRequestNotification(
  receiptId: string,
  deps?: Partial<DocumentRequestDeps>
): Promise<'queued' | 'missing' | 'already'> {
  if (!receiptId) return 'missing';
  const { db, notify, now } = resolveDeps(deps);
  const status = await db.getNotificationStatus(receiptId);
  if (!status) return 'missing';
  if (status === 'queued') return 'already';

  if (status === 'ambiguous') {
    const meta = await db.getNotificationDeliveryMeta(receiptId);
    if (meta?.sink_contract !== 'v1') return 'already';
    if (
      !isIdempotentRetryAllowed('v1', meta.first_post_started_at, now()) ||
      isRetryWindowExpired(meta.first_post_started_at, now())
    ) {
      return 'already';
    }
  }

  const row = await db.getIntakeByReceiptId(receiptId);
  if (!row) return 'missing';
  const submission = JSON.parse(row.submission_json) as NormalizedSubmission;

  const result = await deliverNotification(
    db,
    receiptId,
    submission,
    notify,
    { claim: status === 'pending' },
    now
  );
  if (result === 'queued') return 'queued';
  const after = await db.getNotificationStatus(receiptId);
  if (after === 'queued') return 'already';
  if (after === 'pending' || after === 'ambiguous') return 'already';
  return 'missing';
}

export async function getNotificationRetryStateForReceipt(
  receiptId: string,
  deps?: Partial<DocumentRequestDeps>
): Promise<NotificationRetryState | 'missing'> {
  if (!receiptId) return 'missing';
  const { db, now } = resolveDeps(deps);
  const meta = await db.getNotificationDeliveryMeta(receiptId);
  return classifyNotificationRetryState(meta, now());
}

/** 人手: sink 記録の有無を確認したあと ambiguous を解消（自動 POST なし）。 */
export async function resolveDocumentRequestNotificationAmbiguity(
  receiptId: string,
  resolution: 'never_delivered' | 'sink_confirmed',
  deps?: Partial<DocumentRequestDeps>
): Promise<'resolved' | 'missing'> {
  if (!receiptId) return 'missing';
  const { db } = resolveDeps(deps);
  const ok = await db.resolveNotificationAmbiguity(receiptId, resolution);
  return ok ? 'resolved' : 'missing';
}

/** @deprecated テスト互換。retryDocumentRequestNotification を使う。 */
export const retryMockNotification = retryDocumentRequestNotification;

export const DOCUMENT_REQUEST_INFLIGHT_STALE_SEC = 120;

export async function retryPendingDocumentRequestNotifications(
  deps: DocumentRequestDeps,
  options?: { inflightStaleSec?: number }
): Promise<{ processed: number; queued: number; recoveredInflight: number }> {
  const staleSec = options?.inflightStaleSec ?? DOCUMENT_REQUEST_INFLIGHT_STALE_SEC;
  const recoveredInflight = await deps.db.recoverStaleInflightNotifications(staleSec);
  const receiptIds = await deps.db.listPendingReceiptIds();
  let queued = 0;
  for (const receiptId of receiptIds) {
    const result = await retryDocumentRequestNotification(receiptId, deps);
    if (result === 'queued') queued += 1;
  }
  return { processed: receiptIds.length, queued, recoveredInflight };
}

export function documentRequestNotifyFromEnv(env: {
  DOCUMENT_REQUEST_NOTIFY_URL?: string;
  DOCUMENT_REQUEST_NOTIFY_SECRET?: string;
}): DocumentRequestNotifyConfig | null {
  const url = env.DOCUMENT_REQUEST_NOTIFY_URL?.trim();
  if (!url) return null;
  const secret = env.DOCUMENT_REQUEST_NOTIFY_SECRET?.trim();
  return secret ? { url, secret } : { url };
}
