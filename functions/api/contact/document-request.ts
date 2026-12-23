import { encryptText } from '../../../src/lib/document-request/crypto';
import { purgeExpired, wrapD1Database } from '../../../src/lib/document-request/database';
import {
  isFormPost,
  isRateLimited,
  isSameOrigin,
  readFormObject,
  readJsonObject,
} from '../../../src/lib/document-request/guard';
import {
  acceptDocumentRequest,
  type DocumentRequestPayload,
} from '../../../src/lib/document-request/intake';
import {
  queueApplicantMail,
  type ApplicantMailEnv,
} from '../../../src/lib/document-request/applicant-mail';
import { createDocumentDownloadUrl } from '../../../src/lib/document-request/link';
import { notifyNewRequest } from '../../../src/lib/document-request/notice';
import { passedBotCheck } from '../../../src/lib/document-request/turnstile';
import { messagePage } from '../../../src/lib/document-request/page';
import { documentRequestCopy } from '../../../src/config/document-request-copy';

export async function onRequestPost(context: {
  request: Request;
  env: ApplicantMailEnv & {
    /** ボットの確認の検証用。未設定なら、受付はするが自動返信は送らない。 */
    TURNSTILE_SECRET?: string;
  };
  waitUntil?: (promise: Promise<unknown>) => void;
}): Promise<Response> {
  const { request, env } = context;
  const waitUntil = context.waitUntil?.bind(context);
  if (!env.DOCUMENT_REQUEST_DB) {
    return Response.json({ error: 'db_unconfigured' }, { status: 503 });
  }
  if (!isSameOrigin(request)) return Response.json({ error: 'forbidden' }, { status: 403 });
  const now = Date.now();
  if (isRateLimited(request, now)) return Response.json({ error: 'rate' }, { status: 429 });
  const isForm = isFormPost(request);
  const payload = isForm ? await readFormObject(request) : await readJsonObject(request);
  if (payload === null) return Response.json({ error: 'invalid' }, { status: 400 });

  const encryptionKey = env.PII_ENCRYPTION_KEY;
  const result = await acceptDocumentRequest(payload as unknown as DocumentRequestPayload, {
    db: wrapD1Database(env.DOCUMENT_REQUEST_DB),
    // 鍵が無い間も受付は止めない。送り役の毎朝の点検が、暗号化されていない行の数を知らせる。
    ...(encryptionKey ? { seal: (json: string) => encryptText(encryptionKey, json) } : {}),
  });
  const locale = payload.locale === 'en' ? 'en' : 'ja';
  const copy = documentRequestCopy(locale);
  if (!result.ok) {
    if (!isForm) return Response.json(result, { status: 400 });
    const messages: Record<string, string> = {
      name: copy.msgErrorName,
      email: copy.msgErrorEmail,
      consent: copy.msgErrorConsent,
    };
    const message = messages[result.error] ?? copy.msgErrorInvalid;
    return messagePage({ locale, message, status: 400 });
  }

  const { accepted, ...body } = result;
  let mail = false;
  if (accepted) {
    const requestedAt = Math.floor(now / 1000);
    await notifyNewRequest(
      env,
      { receiptId: body.receiptId, submission: accepted, requestedAt },
      waitUntil
    );
    if (await passedBotCheck(env.TURNSTILE_SECRET, payload.turnstileToken, request)) {
      mail = await queueApplicantMail(
        env,
        { receiptId: body.receiptId, email: accepted.email, locale, requestedAt },
        waitUntil
      );
    }
    const purge = purgeExpired(env.DOCUMENT_REQUEST_DB, requestedAt);
    if (waitUntil) waitUntil(purge);
    else await purge;
  }
  // おとり欄に入力があった送信（受付番号が空）には、リンクを渡さない。
  const downloadUrl = body.receiptId
    ? await createDocumentDownloadUrl(env, body.receiptId, locale, Math.floor(now / 1000))
    : null;
  if (body.receiptId && !downloadUrl) console.error('document-request:link_unavailable');
  const status = result.duplicate ? 202 : 200;
  if (!isForm) return Response.json({ ...body, downloadUrl, mail }, { status });
  const lead = body.receiptId && !downloadUrl ? copy.msgErrorDelivery : copy.msgSuccess;
  return messagePage({
    locale,
    message: `${lead} ${body.receiptId}`.trim(),
    status,
    headers: { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' },
    downloadUrl,
  });
}
