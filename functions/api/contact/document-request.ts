import { encryptText } from '../../../src/lib/document-request/crypto';
import { purgeExpired, wrapD1Database } from '../../../src/lib/document-request/database';
import {
  isRateLimited,
  isSameOrigin,
  readJsonObject,
} from '../../../src/lib/document-request/guard';
import {
  acceptDocumentRequest,
  type DocumentRequestPayload,
} from '../../../src/lib/document-request/intake';
import { notifyNewRequest, type NoticeEnv } from '../../../src/lib/document-request/notice';

export async function onRequestPost(context: {
  request: Request;
  env: NoticeEnv;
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
  const payload = await readJsonObject(request);
  if (payload === null) return Response.json({ error: 'invalid' }, { status: 400 });

  const encryptionKey = env.PII_ENCRYPTION_KEY;
  const result = await acceptDocumentRequest(payload as unknown as DocumentRequestPayload, {
    db: wrapD1Database(env.DOCUMENT_REQUEST_DB),
    // 鍵が無い間も受付は止めない。送り役の毎朝の点検が、暗号化されていない行の数を知らせる。
    ...(encryptionKey ? { seal: (json: string) => encryptText(encryptionKey, json) } : {}),
  });
  if (!result.ok) return Response.json(result, { status: 400 });

  const { accepted, ...body } = result;
  if (accepted) {
    const requestedAt = Math.floor(now / 1000);
    await notifyNewRequest(
      env,
      { receiptId: body.receiptId, submission: accepted, requestedAt },
      waitUntil
    );
    const purge = purgeExpired(env.DOCUMENT_REQUEST_DB, requestedAt);
    if (waitUntil) waitUntil(purge);
    else await purge;
  }
  return Response.json(body, { status: result.duplicate ? 202 : 200 });
}
