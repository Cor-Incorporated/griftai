import { verifyDocumentRequestCronAuth } from '../../../src/lib/document-request/cronAuth';
import { wrapInternalScheduleDatabase } from '../../../src/lib/document-request/internalScheduleDatabase';
import { resolveInternalScheduleD1 } from '../../../src/lib/document-request/internalScheduleDbBinding';
import {
  runInternalScheduleTick,
  type InternalScheduleTickEnv,
} from '../../../src/lib/document-request/internalScheduleLane';

interface Env extends InternalScheduleTickEnv {
  DOCUMENT_REQUEST_INTERNAL_SCHEDULE_DB?: import('../../../src/lib/document-request/database').D1DatabaseLike;
  DOCUMENT_REQUEST_DB?: import('../../../src/lib/document-request/database').D1DatabaseLike;
  DOCUMENT_REQUEST_CRON_SECRET?: string;
}

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  if (!verifyDocumentRequestCronAuth(request, env)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }
  const dbResolution = resolveInternalScheduleD1(env);
  if (!dbResolution.ok) {
    return Response.json({ error: 'internal_db_unconfigured' }, { status: 503 });
  }
  const stats = await runInternalScheduleTick({
    db: wrapInternalScheduleDatabase(dbResolution.d1),
    env,
  });
  return Response.json(stats);
}
