import type {
  DocumentRequestNotifyBody,
  DocumentRequestNotifyConfig,
} from '../../src/lib/document-request/notify';

export function createFakeDocumentRequestNotify(options?: { fail?: boolean; delayMs?: number }): {
  config: DocumentRequestNotifyConfig;
  posts: DocumentRequestNotifyBody[];
} {
  const posts: DocumentRequestNotifyBody[] = [];
  const fetchImpl: typeof fetch = async (_url, init) => {
    if (options?.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    }
    if (options?.fail) {
      return new Response('fail', { status: 500 });
    }
    posts.push(JSON.parse(String(init?.body)) as DocumentRequestNotifyBody);
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };
  return {
    posts,
    config: {
      url: 'https://notify.fake.test/grift-document-request',
      secret: 'test-secret',
      fetchImpl,
    },
  };
}
