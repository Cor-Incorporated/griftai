/**
 * 資料請求の受付。
 *
 * 受付の検査 → 同じ申込の重複確認 → D1 への保存 → 受付IDの返却まで。外へは送らない。
 * 社内への通知は、新しい受付を保存したあとに notice.ts が行う（この結果の accepted を渡す）。
 * PDF はサーバから送らない。クライアントが受付成功のあと自ら取得を始める
 * （F 取得契約: src/lib/document-request/documentRequestPdfFetch.ts）。
 */
import {
  DOCUMENT_REQUEST_CONSENT_VERSION,
  DOCUMENT_REQUEST_ID,
  DOCUMENT_REQUEST_VERSION,
  isDocumentRequestEntryPath,
  normalizeEntryPath,
} from '@/config/document-request';
import type { DocumentRequestDatabase } from './database';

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
  receiptId: string;
  /** 新しく保存した受付だけに付く。通知に使い、応答には含めない。 */
  accepted?: NormalizedSubmission;
}

export interface DocumentRequestDeps {
  db: DocumentRequestDatabase;
  /** 保存する前の変換（暗号化）。未指定はそのまま保存する。 */
  seal?: (submissionJson: string) => Promise<string>;
  /** テスト用の現在時刻（ms）。未指定は Date.now() */
  now?: () => number;
}

export type NormalizedSubmission = {
  name: string;
  email: string;
  company: string;
  locale: string;
  formToken: string;
  entryPath: string;
};

/** フォームの maxlength と同じ上限。フォームを通らない送信にも当てる。 */
const MAX_LENGTH = { name: 100, email: 254, company: 200 } as const;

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

function resolveDeps(deps?: Partial<DocumentRequestDeps>): Required<DocumentRequestDeps> {
  const db = deps?.db ?? testDatabase;
  if (!db) {
    throw new Error('db_unconfigured');
  }
  return {
    db,
    now: deps?.now ?? (() => Date.now()),
    seal: deps?.seal ?? ((submissionJson) => Promise.resolve(submissionJson)),
  };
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
    '', // 検証済み導線（47578e8）と同じ指紋の形を保つ空欄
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
    .map((b) => (b + 0x100).toString(16).slice(1))
    .join('');
  return `R-${y}${m}${d}-${rand}`;
}

function normalizePayload(payload: DocumentRequestPayload):
  | {
      ok: true;
      value: NormalizedSubmission;
    }
  | { ok: false; code: string; honeypot?: boolean } {
  if (payload.website && String(payload.website).trim()) {
    return { ok: false, code: 'honeypot', honeypot: true };
  }
  // 型が合わない入力（直接 API 呼び出しの JSON）でも 500 にしない。String に揃えて検査へ流す。
  const name = String(payload.name || '').trim();
  const email = String(payload.email || '').trim();
  if (!name || name.length > MAX_LENGTH.name) return { ok: false, code: 'name' };
  if (!email || email.length > MAX_LENGTH.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { ok: false, code: 'email' };
  if (payload.consent !== 'yes' && payload.consent !== true) return { ok: false, code: 'consent' };
  const company = String(payload.company || '').trim();
  if (company.length > MAX_LENGTH.company) return { ok: false, code: 'invalid' };
  const formToken = String(payload.formToken || '').trim();
  if (!/^[0-9a-f]{32}$/.test(formToken)) return { ok: false, code: 'invalid' };
  if ((payload.documentId || DOCUMENT_REQUEST_ID) !== DOCUMENT_REQUEST_ID)
    return { ok: false, code: 'invalid' };
  // pagePath はサーバ側でも入口の許可列表で検査する（クライアントだけの約束にしない）。
  // 一致しない値は空として記録する。privacy: 入口以外の参照元を保存しない。
  const rawPagePath = String(payload.pagePath || '').trim();
  const normalizedPath = rawPagePath ? normalizeEntryPath(rawPagePath) : '';
  const entryPath =
    normalizedPath && isDocumentRequestEntryPath(normalizedPath) ? normalizedPath : '';
  return {
    ok: true,
    value: {
      name,
      email,
      company,
      locale: String(payload.locale || '').trim() === 'en' ? 'en' : 'ja',
      formToken,
      entryPath,
    },
  };
}

export async function acceptDocumentRequest(
  payload: DocumentRequestPayload,
  deps?: Partial<DocumentRequestDeps>
): Promise<DocumentRequestResult | { ok: false; error: string }> {
  const { db, seal } = resolveDeps(deps);
  const norm = normalizePayload(payload);
  if (!norm.ok) {
    if (norm.honeypot) {
      // ハニーポット: 行は作らず、通常の受付と同じ見た目だけ返す（受付IDは空）。
      return {
        ok: true,
        status: 'stored',
        delivered: false,
        duplicate: false,
        receiptId: '',
      };
    }
    return { ok: false, error: norm.code };
  }

  const content = contentFingerprint(norm.value);
  const key = await idempotencyKey(norm.value.formToken, content);
  const existing = await db.getIntakeByKey(key);
  if (existing) {
    return {
      ok: true,
      status: 'stored',
      delivered: false,
      duplicate: true,
      receiptId: existing.receipt_id,
    };
  }

  const submissionJson = await seal(JSON.stringify(norm.value));
  let receiptId = newReceiptId();
  let receiptAttempts = 0;
  for (;;) {
    const insertResult = await db.tryInsertIntake({
      idempotencyKey: key,
      receiptId,
      submissionJson,
    });
    if (insertResult === 'inserted') break;
    const raced = await db.getIntakeByKey(key);
    if (raced) {
      return {
        ok: true,
        status: 'stored',
        delivered: false,
        duplicate: true,
        receiptId: raced.receipt_id,
      };
    }
    // 一意違反が受付ID（receipt_id UNIQUE）の衝突だったケース。別申込と同じ
    // 受付IDを重複と取り違えず、受付IDを作り直してやり直す。
    if (receiptAttempts >= 2) throw new Error('receipt_id_conflict');
    receiptId = newReceiptId();
    receiptAttempts++;
  }

  return {
    ok: true,
    status: 'stored',
    delivered: false,
    duplicate: false,
    receiptId,
    accepted: norm.value,
  };
}
