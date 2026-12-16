import { wrapD1Database } from '../../../src/lib/document-request/database';
import {
  acceptDocumentRequest,
  documentRequestNotifyFromEnv,
} from '../../../src/lib/document-request/intake';

interface Env {
  DOCUMENT_REQUEST_DB?: import('../../../src/lib/document-request/database').D1DatabaseLike;
  DOCUMENT_REQUEST_NOTIFY_URL?: string;
  DOCUMENT_REQUEST_NOTIFY_SECRET?: string;
  DOCUMENT_REQUEST_NOTIFY_RELAY?: import('../../../src/lib/document-request/notifyEnv').DocumentRequestNotifyRelayBinding;
}

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  if (!env.DOCUMENT_REQUEST_DB) {
    return Response.json({ error: 'db_unconfigured' }, { status: 503 });
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: 'invalid' }, { status: 400 });
  }
  const result = await acceptDocumentRequest(payload as Record<string, unknown>, {
    db: wrapD1Database(env.DOCUMENT_REQUEST_DB),
    notify: documentRequestNotifyFromEnv(env),
  });
  if (!result.ok) {
    return Response.json(result, { status: 400 });
  }
  const status = result.duplicate ? 202 : 200;
  return Response.json(result, { status });
}
