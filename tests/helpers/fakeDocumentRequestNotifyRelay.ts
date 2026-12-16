import { DOCUMENT_REQUEST_NOTIFY_CONTRACT_V1 } from '../../src/lib/document-request/notifyContract';
import {
  DOCUMENT_REQUEST_NOTIFY_RELAY_URL,
  type DocumentRequestNotifyRelayBinding,
} from '../../src/lib/document-request/notifyEnv';
import type { DocumentRequestNotifyBody } from '../../src/lib/document-request/notify';

export function createFakeDocumentRequestNotifyRelay(options?: {
  fail?: boolean;
  contractV1?: boolean;
}): {
  binding: DocumentRequestNotifyRelayBinding;
  secret: string;
  posts: DocumentRequestNotifyBody[];
  publicFetchCalls: number;
} {
  const posts: DocumentRequestNotifyBody[] = [];
  let publicFetchCalls = 0;
  const seen = new Set<string>();
  const secret = 'relay-binding-test-secret-32chars-min';

  const binding: DocumentRequestNotifyRelayBinding = {
    fetch: async (input, init) => {
      if (input === DOCUMENT_REQUEST_NOTIFY_RELAY_URL || String(input).includes('.internal.test')) {
        const body = JSON.parse(String(init?.body)) as DocumentRequestNotifyBody;
        posts.push(body);
        if (options?.fail) {
          return new Response('fail', { status: 500 });
        }
        const key =
          (init?.headers as Record<string, string> | undefined)?.['x-grift-idempotency-key'] ??
          body.receipt_id;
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
        return new Response(JSON.stringify({ status: 'delivered' }), { status: 200 });
      }
      publicFetchCalls += 1;
      return fetch(input, init);
    },
  };

  return { binding, secret, posts, publicFetchCalls };
}
