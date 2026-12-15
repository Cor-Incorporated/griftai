import { verifyDocumentRequestCronAuth } from '../../../src/lib/document-request/cronAuth';
import { wrapD1Database } from '../../../src/lib/document-request/database';
import {
  documentRequestNotifyFromEnv,
  retryPendingDocumentRequestNotifications,
} from '../../../src/lib/document-request/intake';

interface Env {
  DOCUMENT_REQUEST_DB: import('../../../src/lib/document-request/database').D1DatabaseLike;
  DOCUMENT_REQUEST_NOTIFY_URL?: string;
  DOCUMENT_REQUEST_NOTIFY_SECRET?: string;
  DOCUMENT_REQUEST_NOTIFY_RELAY?: import('../../../src/lib/document-request/notifyEnv').DocumentRequestNotifyRelayBinding;
  DOCUMENT_REQUEST_CRON_SECRET?: string;
}

export async function runDocumentRequestNotifyRetry(
  env: Env
): Promise<{ ok: true; processed: number; queued: number; recoveredInflight: number }> {
  if (!env.DOCUMENT_REQUEST_DB) {
    throw new Error('db_unconfigured');
  }
  const stats = await retryPendingDocumentRequestNotifications({
    db: wrapD1Database(env.DOCUMENT_REQUEST_DB),
    notify: documentRequestNotifyFromEnv(env),
  });
  return { ok: true, ...stats };
}

/** 通知 relay への POST に失敗した受付の再送。Cron 秘密のみ許可（ローカル smoke は偽 secret）。 */
export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  if (!verifyDocumentRequestCronAuth(request, env)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }
  if (!env.DOCUMENT_REQUEST_DB) {
    return Response.json({ error: 'db_unconfigured' }, { status: 503 });
  }
  const stats = await runDocumentRequestNotifyRetry(env);
  return Response.json(stats);
}
