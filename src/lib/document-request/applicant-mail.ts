/**
 * 資料を請求した方への自動返信（改修提案書 第3版 4-3・4-5）。
 *
 * - 送るのは、請求された資料のリンクだけ。宣伝は入れない（入れると、別の同意が要る広告のメールになる）。
 * - フォームに入力された名前と会社名は、本文に入れない。他人のアドレスと宣伝文を入れて送らせないため。
 * - 同じ宛先へは、同じ資料につき 24 時間に 1 通まで。呼び出し側が、ボットの確認を通った請求にだけ使う。
 * - 失敗したら 1 回だけ送り直す。それでもだめなら failed を残し、送り役の毎朝の点検が受付番号を知らせる。
 * corsweb2024 の workers/contact-chat/src/document-mail.ts と同じ決まり。
 */
import { PRODUCT_GUIDE_SLUGS } from '@/config/document-request';
import type { DocumentRequestLocale } from '@/config/document-request-copy';
import { decryptStored } from './crypto';
import { createDocumentDownloadUrl, type DocumentLinkEnv } from './link';
import { addresses, isEmailReady, RESEND_URL, type NoticeEnv } from './notice';
import type { NormalizedSubmission } from './intake';

export type ApplicantMailEnv = NoticeEnv & DocumentLinkEnv;

const SITE = 'https://griftai.org';
const ONE_PER_ADDRESS_SECONDS = 24 * 60 * 60;
/** 1 回目に失敗したとき（または途中で止まったとき）に送り直すまでの秒。 */
export const APPLICANT_MAIL_RETRY_SECONDS = 15 * 60;
const MAX_ATTEMPTS = 2;
const RETRY_BATCH = 10;
const SEND_TIMEOUT_MS = 10_000;

export function buildApplicantMail(
  locale: DocumentRequestLocale,
  receiptId: string,
  url: string
): { subject: string; text: string } {
  if (locale === 'en') {
    return {
      subject: 'Your document from Cor.Inc.: Grift product guide',
      text: [
        'Thank you for requesting the Grift product guide from Cor.Inc.',
        'You can download it from the link below for 7 days.',
        '',
        url,
        '',
        `Reference: ${receiptId}`,
        'If you have any questions, just reply to this email.',
        'If you did not request this document, please ignore this email.',
        '',
        'Cor.Inc.',
        'Tenjin Pine Crest 719, 2-3-10 Tenjin, Chuo-ku, Fukuoka 810-0001, Japan',
        `${SITE}/en/`,
        `Privacy policy: ${SITE}/en/privacy/`,
      ].join('\n'),
    };
  }
  return {
    subject: '【Cor.】ご請求の資料：Grift 導入検討資料',
    text: [
      'Cor.株式会社です。Grift の導入検討資料をご請求いただき、ありがとうございます。',
      '下のリンクから、7日間ダウンロードできます。',
      '',
      url,
      '',
      `受付ID：${receiptId}`,
      'ご質問は、このメールにそのまま返信してください。',
      'お心当たりのない場合は、このメールを破棄してください。',
      '',
      'Cor.株式会社',
      '〒810-0001 福岡県福岡市中央区天神2丁目3-10 天神パインクレスト719号',
      `${SITE}/`,
      `プライバシーポリシー：${SITE}/privacy/`,
    ].join('\n'),
  };
}

interface MailRow {
  receipt_id: string;
  document_slug: string;
  attempts: number;
  created_at: number;
}

/** 同じ宛先かどうかだけを比べる値。鍵がないと作れず、アドレスには戻せない。 */
async function addressHmac(secret: string, slug: string, email: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const message = new TextEncoder().encode(`document-mail|${slug}|${email.toLowerCase()}`);
  const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, message));
  return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function send(env: ApplicantMailEnv, row: MailRow, email: string): Promise<boolean> {
  try {
    const locale = row.document_slug === PRODUCT_GUIDE_SLUGS.en ? 'en' : 'ja';
    // 期限は控えの作成時刻から決める。送り直しても本文が変わらず、Resend が 1 通にまとめられる。
    const path = await createDocumentDownloadUrl(
      env,
      row.receipt_id,
      locale,
      row.created_at,
      'mail'
    );
    const [to] = addresses(email);
    if (!path || !to || !isEmailReady(env)) return false;
    const response = await fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        'content-type': 'application/json',
        'Idempotency-Key': `grift-document-link-${row.receipt_id}`,
      },
      body: JSON.stringify({
        from: addresses(env.NOTICE_FROM_EMAIL)[0],
        to: [to],
        reply_to: addresses(env.NOTICE_TO_EMAILS)[0],
        ...buildApplicantMail(locale, row.receipt_id, `${SITE}${path}`),
      }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    await response.body?.cancel();
    return response.ok;
  } catch {
    // 宛先を含みうるので、内容はログに出さない。
    return false;
  }
}

async function deliver(
  env: ApplicantMailEnv,
  row: MailRow,
  email: string,
  now: number
): Promise<boolean> {
  const sent = await send(env, row, email);
  if (!sent) console.error('document-applicant-mail:send_failed');
  const attempts = row.attempts + 1;
  const db = env.DOCUMENT_REQUEST_DB!;
  try {
    await (
      sent
        ? db
            .prepare(
              "UPDATE document_applicant_mail SET state='sent', attempts=?, sent_at=?, last_error='' WHERE receipt_id=? AND state='pending'"
            )
            .bind(attempts, now, row.receipt_id)
        : db
            .prepare(
              "UPDATE document_applicant_mail SET state=?, attempts=?, next_attempt_at=?, last_error='send_failed' WHERE receipt_id=? AND state='pending'"
            )
            .bind(
              attempts >= MAX_ATTEMPTS ? 'failed' : 'pending',
              attempts,
              now + APPLICANT_MAIL_RETRY_SECONDS,
              row.receipt_id
            )
    ).run();
  } catch {
    console.error('document-applicant-mail:record_failed');
  }
  return sent;
}

/**
 * 控えを残してから、応答のあとに 1 通送る。送ることにしたとき true を返す。
 * 設定が足りない、24 時間以内に送った、控えを残せない、のどれかなら送らずに false（受付は止めない）。
 */
export async function queueApplicantMail(
  env: ApplicantMailEnv,
  request: { receiptId: string; email: string; locale: DocumentRequestLocale; requestedAt: number },
  waitUntil: ((promise: Promise<unknown>) => void) | undefined
): Promise<boolean> {
  const { receiptId, email, locale, requestedAt: now } = request;
  const slug = PRODUCT_GUIDE_SLUGS[locale];
  try {
    if (!env.DOCUMENT_REQUEST_DB || !isEmailReady(env) || addresses(email).length !== 1) {
      return false;
    }
    if (!(await createDocumentDownloadUrl(env, receiptId, locale, now, 'mail'))) return false;
    const address = await addressHmac(env.DOCUMENT_LINK_SECRET!, slug, email);
    const inserted = (await env.DOCUMENT_REQUEST_DB.prepare(
      `INSERT INTO document_applicant_mail
         (receipt_id, document_slug, address_hmac, next_attempt_at, created_at)
       SELECT ?, ?, ?, ?, ?
       WHERE NOT EXISTS
         (SELECT 1 FROM document_applicant_mail WHERE address_hmac = ? AND created_at > ?)
       ON CONFLICT (receipt_id) DO NOTHING`
    )
      .bind(
        receiptId,
        slug,
        address,
        now + APPLICANT_MAIL_RETRY_SECONDS,
        now,
        address,
        now - ONE_PER_ADDRESS_SECONDS
      )
      .run()) as { meta?: { changes?: number } };
    if (inserted.meta?.changes !== 1) return false;
  } catch {
    // migration 0004 の適用前を含む。控えが無いと 24 時間に 1 通を守れないので、送らない。
    console.error('document-applicant-mail:record_failed');
    return false;
  }
  const row = { receipt_id: receiptId, document_slug: slug, attempts: 0, created_at: now };
  const sending = deliver(env, row, email, now);
  if (waitUntil) waitUntil(sending);
  else await sending;
  return true;
}

/** 1 回目に届かなかった分と、途中で止まった分を送り直す。送り役の 15 分ごとの合図で動く。 */
export async function retryDueApplicantMails(
  env: ApplicantMailEnv,
  now: number
): Promise<{ sent: number; failed: number }> {
  const tally = { sent: 0, failed: 0 };
  const due = await env
    .DOCUMENT_REQUEST_DB!.prepare(
      `SELECT m.receipt_id, m.document_slug, m.attempts, m.created_at, r.submission_json
       FROM document_applicant_mail m JOIN document_request_intake r ON r.receipt_id = m.receipt_id
       WHERE m.state = 'pending' AND m.next_attempt_at <= ?
       ORDER BY m.next_attempt_at LIMIT ?`
    )
    .bind(now, RETRY_BATCH)
    .all<MailRow & { submission_json: string }>();
  for (const row of due.results ?? []) {
    let email = '';
    try {
      const stored = await decryptStored(env.PII_ENCRYPTION_KEY, row.submission_json);
      email = (JSON.parse(stored) as NormalizedSubmission).email;
    } catch {
      // 宛先が読めない。空のまま送信に失敗させ、控えに failed を残す。
    }
    if (await deliver(env, row, email, now)) tally.sent++;
    else tally.failed++;
  }
  return tally;
}
