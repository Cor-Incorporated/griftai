import { acceptDocumentRequest } from '../../../src/lib/document-request/intake';

interface Env {
  DOCUMENT_REQUEST_MOCK_NOTIFY_FAIL?: string;
}

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const { request, env } = context;
  if (env.DOCUMENT_REQUEST_MOCK_NOTIFY_FAIL === '1') {
    process.env.DOCUMENT_REQUEST_MOCK_NOTIFY_FAIL = '1';
  }
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: 'invalid' }, { status: 400 });
  }
  const result = await acceptDocumentRequest(payload as Record<string, unknown>);
  if (!result.ok) {
    return Response.json(result, { status: 400 });
  }
  const status = result.duplicate ? 202 : 200;
  return Response.json(result, { status });
}