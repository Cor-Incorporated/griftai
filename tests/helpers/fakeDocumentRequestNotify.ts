import { DOCUMENT_REQUEST_NOTIFY_CONTRACT_V1 } from '../../src/lib/document-request/notifyContract';
import type {
  DocumentRequestNotifyBody,
  DocumentRequestNotifyConfig,
} from '../../src/lib/document-request/notify';

export function createFakeDocumentRequestNotify(options?: {
  fail?: boolean;
  /** wire 到達前に fetch 自体が失敗（応答喪失の模倣） */
  networkReject?: boolean;
  delayMs?: number;
  /** sink が v1 契約 JSON を返す（idempotent duplicate を模倣） */
  contractV1?: boolean;
}): {
  config: DocumentRequestNotifyConfig;
  posts: DocumentRequestNotifyBody[];
  idempotencyKeys: string[];
} {
  const posts: DocumentRequestNotifyBody[] = [];
  const idempotencyKeys: string[] = [];
  const seen = new Set<string>();

  const fetchImpl: typeof fetch = async (_url, init) => {
    if (options?.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    }
    if (options?.networkReject) {
      throw new Error('notify_network_lost');
    }
    const body = JSON.parse(String(init?.body)) as DocumentRequestNotifyBody;
    posts.push(body);
    if (options?.fail) {
      return new Response('fail', { status: 500 });
    }
    const key =
      (init?.headers as Record<string, string> | undefined)?.['x-grift-idempotency-key'] ??
      body.receipt_id;
    idempotencyKeys.push(key);
    if (options?.contractV1) {
      const outcome = seen.has(key) ? 'duplicate' : 'accepted';
      seen.add(key);
      return new Response(
        JSON.stringify({
          contract: DOCUMENT_REQUEST_NOTIFY_CONTRACT_V1,
          outcome,
          idempotency_key: key,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  return {
    posts,
    idempotencyKeys,
    config: {
      url: 'https://notify.fake.test/grift-document-request',
      secret: 'test-secret',
      fetchImpl,
    },
  };
}
