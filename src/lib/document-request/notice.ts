/**
 * 資料請求の社内への通知。Slack（送り役の Worker を service binding で呼ぶ）と、担当へのメール（Resend）。
 *
 * - 設定がそろったものだけ動く。1 つも無ければ、これまでどおり受付だけをする。
 * - 控え（document_notice）を残してから、応答のあとに 1 回送る。通知の失敗で受付とダウンロードは止めない。
 * - Slack の再送は送り役の定期実行、メールの再送は送り役の合図を受けた /api/contact/document-notice が行う
 *   （申込みの内容を復号できるのは、このサイトだけのため）。
 * - Slack へ氏名とメールアドレスは送らない。返信に要る連絡先は、件名に受付番号の入ったメールだけに書く。
 */
import { DOCUMENT_REQUEST_CONSENT_VERSION, DOCUMENT_REQUEST_ID } from '@/config/document-request';
import { decryptStored } from './crypto';
import type { D1DatabaseLike } from './database';
import type { NormalizedSubmission } from './intake';

export interface NoticeEnv {
  DOCUMENT_REQUEST_DB?: D1DatabaseLike;
  /** 送り役（cor-notice-slack-relay）の service binding。 */
  NOTICE_RELAY?: { fetch: typeof fetch };
  /** 送り役の SLACK_RELAY_SECRET と同じ値。メールの再送の合図の確認にも使う。 */
  SLACK_RELAY_SECRET?: string;
  RESEND_API_KEY?: string;
  /** カンマ区切り。 */
  NOTICE_TO_EMAILS?: string;
  NOTICE_FROM_EMAIL?: string;
  PII_ENCRYPTION_KEY?: string;
}

export interface NoticeSubject {
  receiptId: string;
  submission: NormalizedSubmission;
  /** 受付の時刻（unix 秒）。 */
  requestedAt: number;
}

/** 失敗の回数ごとの、次に送るまでの秒。5 回目の失敗で打ち切る（送り役の RETRY_DELAYS_SECONDS と同じ）。 */
export const RETRY_DELAYS_SECONDS = [15 * 60, 30 * 60, 60 * 60, 3 * 60 * 60] as const;
const MAX_ATTEMPTS = RETRY_DELAYS_SECONDS.length + 1;
/** binding の宛先。公開の URL は使わない。 */
const RELAY_URL = 'https://cor-notice-slack-relay.internal/notify';
export const RESEND_URL = 'https://api.resend.com/emails';
const RELAY_TIMEOUT_MS = 15_000;
const EMAIL_TIMEOUT_MS = 10_000;
const RETRY_BATCH = 10;
const ADDRESS = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/;
const MIN_SECRET_LENGTH = 32;

type Outcome = { ok: true } | { ok: false; error: string; retryAfterSeconds?: number };

export function addresses(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((address) => address.trim())
    .filter((address) => ADDRESS.test(address));
}

export function isSlackReady(env: NoticeEnv): boolean {
  return (
    typeof env.NOTICE_RELAY?.fetch === 'function' &&
    (env.SLACK_RELAY_SECRET ?? '').trim().length >= MIN_SECRET_LENGTH
  );
}

export function isEmailReady(env: NoticeEnv): boolean {
  return (
    Boolean(env.RESEND_API_KEY) &&
    addresses(env.NOTICE_TO_EMAILS).length > 0 &&
    addresses(env.NOTICE_FROM_EMAIL).length === 1
  );
}

/** 控えと Slack に共通の項目。立場と目的は、フォームに欄ができるまで ''。 */
function noticeMeta({ submission, requestedAt }: NoticeSubject) {
  return {
    document: DOCUMENT_REQUEST_ID,
    locale: submission.locale === 'en' ? 'en' : 'ja',
    role: '',
    purpose: '',
    entryPath: submission.entryPath,
    requestedAt,
  };
}

async function postToRelay(env: NoticeEnv, subject: NoticeSubject): Promise<Outcome> {
  try {
    const response = await env.NOTICE_RELAY!.fetch(RELAY_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.SLACK_RELAY_SECRET!.trim()}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        receiptId: subject.receiptId,
        label: 'document-request',
        site: 'griftai.org',
        company: subject.submission.company,
        ...noticeMeta(subject),
      }),
      signal: AbortSignal.timeout(RELAY_TIMEOUT_MS),
    });
    const ack = (await response.json()) as {
      ok?: unknown;
      receiptId?: unknown;
      retryAfterSeconds?: unknown;
    };
    if (response.ok && ack.ok === true && ack.receiptId === subject.receiptId) return { ok: true };
    const wait = typeof ack.retryAfterSeconds === 'number' ? ack.retryAfterSeconds : 0;
    return { ok: false, error: `relay_${response.status}`, retryAfterSeconds: wait };
  } catch {
    return { ok: false, error: 'relay_unreachable' };
  }
}

/** 入力された文字で、メールの本文に偽の行を足せないようにする。 */
function oneLine(value: string): string {
  return value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').trim();
}

function emailText({ receiptId, submission, requestedAt }: NoticeSubject): string {
  const time = new Intl.DateTimeFormat('ja-JP', {
    timeZone: 'Asia/Tokyo',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(requestedAt * 1000));
  return [
    'griftai.org で資料の請求を受け付けました。',
    '請求した方の画面では、PDF のダウンロードが始まっています。',
    'ボットの確認を通った請求には、7日間使えるリンクも自動のメールで送ります。',
    'このメールに返信すると、請求した方へ届きます。',
    '',
    `受付番号: ${receiptId}`,
    `受付の時刻: ${time}`,
    `会社名: ${oneLine(submission.company) || '(未記入)'}`,
    `氏名: ${oneLine(submission.name)}`,
    `メール: ${oneLine(submission.email)}`,
    `ページの言語: ${submission.locale === 'en' ? '英語' : '日本語'}`,
    `来たページ: ${submission.entryPath || '(記録なし)'}`,
    `資料: ${DOCUMENT_REQUEST_ID}`,
    `同意の版: ${DOCUMENT_REQUEST_CONSENT_VERSION}`,
  ].join('\n');
}

async function sendStaffEmail(env: NoticeEnv, subject: NoticeSubject): Promise<Outcome> {
  const replyTo = subject.submission.email;
  try {
    const response = await fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        'content-type': 'application/json',
        // 同じ受付の再送は、Resend が 1 通にまとめる。
        'Idempotency-Key': `grift-document-notice-${subject.receiptId}`,
      },
      body: JSON.stringify({
        from: addresses(env.NOTICE_FROM_EMAIL)[0],
        to: addresses(env.NOTICE_TO_EMAILS),
        ...(ADDRESS.test(replyTo) ? { reply_to: replyTo } : {}),
        subject: `[資料請求] griftai.org 受付 ${subject.receiptId}`,
        text: emailText(subject),
      }),
      signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    });
    await response.body?.cancel();
    return response.ok ? { ok: true } : { ok: false, error: `email_${response.status}` };
  } catch {
    return { ok: false, error: 'email_unreachable' };
  }
}

/** 控えの読み書きの失敗（migration 0002 の適用前を含む）で、受付と送信を止めない。 */
async function safely(step: string, work: () => Promise<unknown>): Promise<void> {
  try {
    await work();
  } catch {
    console.error(`document-notice:${step}`);
  }
}

async function record(
  env: NoticeEnv,
  subject: NoticeSubject,
  slack: boolean,
  email: boolean
): Promise<void> {
  const firstRetry = subject.requestedAt + RETRY_DELAYS_SECONDS[0];
  await safely('record_failed', () =>
    env
      .DOCUMENT_REQUEST_DB!.prepare(
        `INSERT INTO document_notice
           (receipt_id, state, next_attempt_at, meta_json, created_at, email_state, email_next_attempt_at)
         VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (receipt_id) DO NOTHING`
      )
      .bind(
        subject.receiptId,
        slack ? 'pending' : 'off',
        firstRetry,
        JSON.stringify(noticeMeta(subject)),
        subject.requestedAt,
        email ? 'pending' : 'off',
        firstRetry
      )
      .run()
  );
}

async function deliverSlack(env: NoticeEnv, subject: NoticeSubject, now: number): Promise<void> {
  const outcome = await postToRelay(env, subject);
  const db = env.DOCUMENT_REQUEST_DB!;
  await safely('slack_record_failed', () =>
    outcome.ok
      ? db
          .prepare(
            "UPDATE document_notice SET state='sent', sent_at=? WHERE receipt_id=? AND state='pending'"
          )
          .bind(now, subject.receiptId)
          .run()
      : db
          .prepare(
            "UPDATE document_notice SET attempts=attempts+1, next_attempt_at=?, last_error=? WHERE receipt_id=? AND state='pending'"
          )
          .bind(
            now + Math.max(RETRY_DELAYS_SECONDS[0], outcome.retryAfterSeconds ?? 0),
            outcome.error,
            subject.receiptId
          )
          .run()
  );
  if (!outcome.ok) console.error('document-notice:slack_failed');
}

async function deliverEmail(
  env: NoticeEnv,
  subject: NoticeSubject,
  failures: number,
  now: number
): Promise<boolean> {
  const outcome = await sendStaffEmail(env, subject);
  const attempts = failures + 1;
  const gaveUp = attempts >= MAX_ATTEMPTS;
  const db = env.DOCUMENT_REQUEST_DB!;
  await safely('email_record_failed', () =>
    outcome.ok
      ? db
          .prepare(
            "UPDATE document_notice SET email_state='sent' WHERE receipt_id=? AND email_state='pending'"
          )
          .bind(subject.receiptId)
          .run()
      : db
          .prepare(
            "UPDATE document_notice SET email_state=?, email_attempts=?, email_next_attempt_at=? WHERE receipt_id=? AND email_state='pending'"
          )
          .bind(
            gaveUp ? 'failed' : 'pending',
            attempts,
            now + (RETRY_DELAYS_SECONDS[failures] ?? 0),
            subject.receiptId
          )
          .run()
  );
  if (!outcome.ok) console.error('document-notice:email_failed');
  return outcome.ok;
}

/** 新しい受付を保存した直後に 1 回だけ呼ぶ。控えは待ち、送るのは応答のあと（waitUntil）。 */
export async function notifyNewRequest(
  env: NoticeEnv,
  subject: NoticeSubject,
  waitUntil: ((promise: Promise<unknown>) => void) | undefined
): Promise<void> {
  const slack = isSlackReady(env);
  const email = isEmailReady(env);
  if (!slack && !email) return;
  await record(env, subject, slack, email);
  const sending = Promise.all([
    slack ? deliverSlack(env, subject, subject.requestedAt) : undefined,
    email ? deliverEmail(env, subject, 0, subject.requestedAt) : undefined,
  ]);
  if (waitUntil) waitUntil(sending);
  else await sending;
}

type DueEmail = {
  receipt_id: string;
  email_attempts: number;
  created_at: number;
  submission_json: string;
};

/** 届いていない通知メールのうち、送る時刻を過ぎたものを送り直す。 */
export async function retryDueEmails(
  env: NoticeEnv,
  now: number
): Promise<{ sent: number; failed: number }> {
  const tally = { sent: 0, failed: 0 };
  if (!isEmailReady(env)) return tally;
  const due = await env
    .DOCUMENT_REQUEST_DB!.prepare(
      `SELECT n.receipt_id, n.email_attempts, n.created_at, r.submission_json
       FROM document_notice n JOIN document_request_intake r ON r.receipt_id = n.receipt_id
       WHERE n.email_state = 'pending' AND n.email_next_attempt_at <= ?
       ORDER BY n.email_next_attempt_at LIMIT ?`
    )
    .bind(now, RETRY_BATCH)
    .all<DueEmail>();
  for (const row of due.results ?? []) {
    try {
      const submission = JSON.parse(
        await decryptStored(env.PII_ENCRYPTION_KEY, row.submission_json)
      ) as NormalizedSubmission;
      const subject = { receiptId: row.receipt_id, submission, requestedAt: row.created_at };
      if (await deliverEmail(env, subject, row.email_attempts, now)) tally.sent++;
      else tally.failed++;
    } catch {
      // 復号できない行は残す。毎朝の点検が「通知メール未達」として知らせる。
      console.error('document-notice:email_unreadable');
      tally.failed++;
    }
  }
  return tally;
}
