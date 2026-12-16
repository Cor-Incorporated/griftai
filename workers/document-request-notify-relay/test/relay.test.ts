import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import worker from '../src/relay';
import type { RelayEnv } from '../src/env';
import { SINK_FETCH_TIMEOUT_MS } from '../src/webhook';

/**
 * All tests run against a fake global fetch. Zero network, zero real sends.
 * Expected strings are hardcoded on purpose: these tests pin the contract
 * against the exact wire emitted by the tracked Grift sender
 * (src/lib/document-request/notify.ts; provenance in README §0).
 */

const VALID_SECRET = 'relay-fixture-secret-ABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789';
const WEBHOOK_URL =
  'https://hooks.slack.com/services/T0TESTFIX/B0TESTFIX/casecallFixtureTestOnly0000';
const BASE_URL = 'https://grift-relay.invalid';
const DELIVERED_BODY = '{"status":"delivered"}';
const AMBIGUOUS_BODY = '{"status":"ambiguous"}';
const UNAUTHORIZED_BODY = '{"error":"unauthorized"}';
const INVALID_REQUEST_BODY = '{"error":"invalid_request"}';
const UNAVAILABLE_BODY = '{"error":"relay_unavailable"}';
const V1_CONTRACT_MARKER = 'grift-document-request-notify-v1';

/** The exact fixed fixture tuple (hardcoded literals — the contract pin). */
const FIXED_RECEIPT_ID = 'R-20261214-c0de';
const FIXED_CONTACT = {
  name: 'Fixture Requester',
  email: 'requester-notify-fixture@example.test',
  company: 'Fixture Company LLC',
};

/** Old r20 wire (Bearer + invented body shape) — must stay rejected. */
function makeLegacyR20Body(): string {
  return JSON.stringify({
    fixture: 'grift-docreq-notify-test-fixture',
    receiptId: FIXED_RECEIPT_ID,
    requesterEmail: FIXED_CONTACT.email,
    requesterName: FIXED_CONTACT.name,
    requesterCompany: FIXED_CONTACT.company,
  });
}

type RecordedCall = { url: string; init: RequestInit | undefined };

let recordedCalls: RecordedCall[];
let sinkBehavior: (() => Promise<Response>) | null;
const realFetch: typeof fetch = globalThis.fetch;

beforeEach(() => {
  recordedCalls = [];
  sinkBehavior = null;
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url =
      input instanceof Request
        ? input.url
        : input instanceof URL
          ? input.toString()
          : String(input);
    recordedCalls.push({ url, init });
    if (sinkBehavior === null) throw new Error('fake fetch: no sink behavior configured');
    return sinkBehavior();
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  sinkBehavior = null;
});

function makeEnv(overrides: Partial<RelayEnv> = {}): RelayEnv {
  return {
    GRIFT_SLACK_RELAY_SECRET: VALID_SECRET,
    GRIFT_SLACK_WEBHOOK_URL: WEBHOOK_URL,
    ...overrides,
  };
}

function makeWireBody(
  topOverrides: Record<string, unknown> = {},
  contactOverrides: Record<string, unknown> = {}
): string {
  return JSON.stringify({
    type: 'document_request',
    receipt_id: FIXED_RECEIPT_ID,
    document_id: 'grift-cli-overview',
    locale: 'ja',
    entry_path: '/contact/',
    contact: { ...FIXED_CONTACT, ...contactOverrides },
    ...topOverrides,
  });
}

async function relayPost(
  body: string | null,
  options: {
    env?: RelayEnv;
    secret?: string | null;
    idempotencyKey?: string | null;
    authorization?: string;
    contentType?: string;
    accept?: string | null;
    url?: string;
    method?: string;
  } = {}
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.secret !== null) {
    headers['x-document-request-notify-secret'] = options.secret ?? VALID_SECRET;
  }
  if (options.idempotencyKey !== null) {
    headers['x-grift-idempotency-key'] = options.idempotencyKey ?? FIXED_RECEIPT_ID;
  }
  if (typeof options.authorization === 'string') {
    headers.authorization = options.authorization;
  }
  headers['content-type'] = options.contentType ?? 'application/json';
  if (options.accept !== null) {
    headers.accept = options.accept ?? 'application/json';
  }
  const init: RequestInit =
    body === null
      ? { method: options.method ?? 'POST', headers }
      : { method: options.method ?? 'POST', headers, body };
  return worker.fetch(
    new Request(options.url ?? `${BASE_URL}/notify`, init),
    options.env ?? makeEnv()
  );
}

describe('mock contract: exact tracked sender wire', () => {
  test('exact sender wire fixture is delivered and posts to the pinned sink exactly once', async () => {
    sinkBehavior = () => Promise.resolve(new Response('ok', { status: 200 }));
    const res = await relayPost(makeWireBody());
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(DELIVERED_BODY);
    expect(recordedCalls.length).toBe(1);
    expect(recordedCalls[0].url).toBe(WEBHOOK_URL);
  });

  test("2xx response body is legacy 'none' under the sender's parser — never a false v1 claim", async () => {
    sinkBehavior = () => Promise.resolve(new Response('ok', { status: 200 }));
    const res = await relayPost(makeWireBody());
    const body = await res.text();
    const parsed = JSON.parse(body) as Record<string, unknown>;
    expect(parsed.contract).toBeUndefined();
    expect(parsed.outcome).toBeUndefined();
    expect(parsed.idempotency_key).toBeUndefined();
    expect(body).not.toContain(V1_CONTRACT_MARKER);
  });

  test('missing accept header still delivers (advisory headers are not gated)', async () => {
    sinkBehavior = () => Promise.resolve(new Response('ok', { status: 200 }));
    const res = await relayPost(makeWireBody(), { accept: null });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(DELIVERED_BODY);
    expect(recordedCalls.length).toBe(1);
  });
});

describe('old incompatible r20 wire is rejected', () => {
  test('r20 Bearer Authorization + old fixture body (no secret header) → generic 401, no sink call', async () => {
    const res = await relayPost(makeLegacyR20Body(), {
      authorization: `Bearer ${VALID_SECRET}`,
      secret: null,
      idempotencyKey: null,
    });
    expect(res.status).toBe(401);
    expect(await res.text()).toBe(UNAUTHORIZED_BODY);
    expect(res.headers.get('www-authenticate')).toBeNull();
    expect(recordedCalls.length).toBe(0);
  });

  test('Authorization: Bearer never authenticates (relay reads only the secret header)', async () => {
    const res = await relayPost(makeWireBody(), {
      authorization: `Bearer ${VALID_SECRET}`,
      secret: null,
    });
    expect(res.status).toBe(401);
    expect(await res.text()).toBe(UNAUTHORIZED_BODY);
    expect(recordedCalls.length).toBe(0);
  });

  test('old fixture body with valid new-style headers → 400, no sink call', async () => {
    const res = await relayPost(makeLegacyR20Body());
    expect(res.status).toBe(400);
    expect(await res.text()).toBe(INVALID_REQUEST_BODY);
    expect(recordedCalls.length).toBe(0);
  });
});

describe('route and method surface', () => {
  test('GET /notify → generic 405, no sink call', async () => {
    const res = await relayPost(null, { method: 'GET' });
    expect(res.status).toBe(405);
    expect(await res.text()).toBe('{"error":"method_not_allowed"}');
    expect(recordedCalls.length).toBe(0);
  });

  test('POST /other → generic 404, no sink call', async () => {
    const res = await relayPost(makeWireBody(), { url: `${BASE_URL}/other` });
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('{"error":"not_found"}');
    expect(recordedCalls.length).toBe(0);
  });

  test('POST /notify?x=1 (query string) → generic 404, no sink call', async () => {
    const res = await relayPost(makeWireBody(), { url: `${BASE_URL}/notify?x=1` });
    expect(res.status).toBe(404);
    expect(recordedCalls.length).toBe(0);
  });
});

describe('secret header auth (x-document-request-notify-secret)', () => {
  test('missing secret header → generic 401, no sink call', async () => {
    const res = await relayPost(makeWireBody(), { secret: null });
    expect(res.status).toBe(401);
    expect(await res.text()).toBe(UNAUTHORIZED_BODY);
    expect(recordedCalls.length).toBe(0);
  });

  test('wrong secret (same length) → generic 401, no sink call', async () => {
    const wrong = `${VALID_SECRET.slice(0, -1)}X`;
    const res = await relayPost(makeWireBody(), { secret: wrong });
    expect(res.status).toBe(401);
    expect(await res.text()).toBe(UNAUTHORIZED_BODY);
    expect(recordedCalls.length).toBe(0);
  });

  test('auth failures are generic: missing vs wrong secret produce identical responses', async () => {
    const missing = await relayPost(makeWireBody(), { secret: null });
    const wrong = await relayPost(makeWireBody(), {
      secret: 'definitely-not-the-configured-secret-000000000000000000',
    });
    expect(missing.status).toBe(wrong.status);
    expect(await missing.text()).toBe(await wrong.text());
    expect([...missing.headers.entries()]).toEqual([...wrong.headers.entries()]);
  });

  test('overlong presented secret → generic 401, no sink call', async () => {
    const res = await relayPost(makeWireBody(), { secret: 'x'.repeat(600) });
    expect(res.status).toBe(401);
    expect(recordedCalls.length).toBe(0);
  });

  test('unconfigured secret → fail closed 401, no sink call', async () => {
    const res = await relayPost(makeWireBody(), {
      env: makeEnv({ GRIFT_SLACK_RELAY_SECRET: undefined }),
    });
    expect(res.status).toBe(401);
    expect(await res.text()).toBe(UNAUTHORIZED_BODY);
    expect(recordedCalls.length).toBe(0);
  });

  test('low-entropy configured secret (too short) → fail closed even when presented matches', async () => {
    const weak = 'shortsecret123';
    const res = await relayPost(makeWireBody(), {
      env: makeEnv({ GRIFT_SLACK_RELAY_SECRET: weak }),
      secret: weak,
    });
    expect(res.status).toBe(401);
    expect(recordedCalls.length).toBe(0);
  });

  test('low-entropy configured secret (single character class) → fail closed', async () => {
    const weak = 'a'.repeat(40);
    const res = await relayPost(makeWireBody(), {
      env: makeEnv({ GRIFT_SLACK_RELAY_SECRET: weak }),
      secret: weak,
    });
    expect(res.status).toBe(401);
    expect(recordedCalls.length).toBe(0);
  });
});

describe('exact sender-wire fixture gate (one fixed tuple, nothing wider)', () => {
  test('x-grift-idempotency-key ≠ body receipt_id → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody(), { idempotencyKey: 'R-20261214-c0df' });
    expect(res.status).toBe(400);
    expect(await res.text()).toBe(INVALID_REQUEST_BODY);
    expect(recordedCalls.length).toBe(0);
  });

  test('missing x-grift-idempotency-key → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody(), { idempotencyKey: null });
    expect(res.status).toBe(400);
    expect(await res.text()).toBe(INVALID_REQUEST_BODY);
    expect(recordedCalls.length).toBe(0);
  });

  test('different receipt_id (tracked format) in body and header → 400 (tuple is pinned)', async () => {
    const other = 'R-20261214-c0df';
    const res = await relayPost(makeWireBody({ receipt_id: other }), { idempotencyKey: other });
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('receipt_id outside the tracked format → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({ receipt_id: 'dr_test_0001' }), {
      idempotencyKey: 'dr_test_0001',
    });
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('wrong document_id (any other document) → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({ document_id: 'grift-investor-deck' }));
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('wrong type → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({ type: 'contact_request' }));
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('wrong locale → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({ locale: 'en' }));
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('wrong entry_path → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({ entry_path: '/' }));
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('non-.test contact email → 400, no sink call', async () => {
    const res = await relayPost(
      makeWireBody({}, { email: 'requester-notify-fixture@example.com' })
    );
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('different contact name → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({}, { name: 'Someone Else' }));
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('different contact company → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({}, { company: 'Other Company' }));
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('contact replaced by a string → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({ contact: 'Fixture Requester' }));
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('extra top-level field (webhook/channel override attempt) → 400, no sink call', async () => {
    const res = await relayPost(
      makeWireBody({ slackWebhook: 'https://evil.example/hook', channel: '#general' })
    );
    expect(res.status).toBe(400);
    expect(await res.text()).toBe(INVALID_REQUEST_BODY);
    expect(recordedCalls.length).toBe(0);
  });

  test('extra field inside contact → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({}, { phone: '+15550000000' }));
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('missing top-level field (no locale) → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody({ locale: undefined }));
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('non-JSON content type → 400, no sink call', async () => {
    const res = await relayPost(makeWireBody(), { contentType: 'text/plain' });
    expect(res.status).toBe(400);
    expect(await res.text()).toBe(INVALID_REQUEST_BODY);
    expect(recordedCalls.length).toBe(0);
  });

  test('malformed JSON body → 400, no sink call', async () => {
    const res = await relayPost('{not json');
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('empty body → 400, no sink call', async () => {
    const res = await relayPost('');
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('POST with no body at all → 400, no sink call', async () => {
    const res = await relayPost(null);
    expect(res.status).toBe(400);
    expect(recordedCalls.length).toBe(0);
  });

  test('oversized body → 400 (size bounded before allocation), no sink call', async () => {
    const res = await relayPost(makeWireBody({}, { name: 'x'.repeat(9000) }));
    expect(res.status).toBe(400);
    expect(await res.text()).toBe(INVALID_REQUEST_BODY);
    expect(recordedCalls.length).toBe(0);
  });
});

describe('slack webhook pinning (env only, never request-controlled)', () => {
  const invalidWebhooks: Array<[string, string]> = [
    [
      'http scheme',
      'http://hooks.slack.com/services/T0TESTFIX/B0TESTFIX/casecallFixtureTestOnly0000',
    ],
    ['wrong host', 'https://evil.example/services/T0TESTFIX/B0TESTFIX/casecallFixtureTestOnly0000'],
    [
      'userinfo',
      'https://user:pass@hooks.slack.com/services/T0TESTFIX/B0TESTFIX/casecallFixtureTestOnly0000',
    ],
    [
      'explicit port',
      'https://hooks.slack.com:8443/services/T0TESTFIX/B0TESTFIX/casecallFixtureTestOnly0000',
    ],
    [
      'query string',
      'https://hooks.slack.com/services/T0TESTFIX/B0TESTFIX/casecallFixtureTestOnly0000?x=1',
    ],
    [
      'fragment',
      'https://hooks.slack.com/services/T0TESTFIX/B0TESTFIX/casecallFixtureTestOnly0000#f',
    ],
    ['non-services path', 'https://hooks.slack.com/api/chat.postMessage'],
  ];

  for (const [label, webhook] of invalidWebhooks) {
    test(`invalid webhook (${label}) → 500 relay_unavailable, no sink call`, async () => {
      const res = await relayPost(makeWireBody(), {
        env: makeEnv({ GRIFT_SLACK_WEBHOOK_URL: webhook }),
      });
      expect(res.status).toBe(500);
      expect(await res.text()).toBe(UNAVAILABLE_BODY);
      expect(recordedCalls.length).toBe(0);
    });
  }

  test('unconfigured webhook → 500, no sink call', async () => {
    const res = await relayPost(makeWireBody(), {
      env: makeEnv({ GRIFT_SLACK_WEBHOOK_URL: undefined }),
    });
    expect(res.status).toBe(500);
    expect(await res.text()).toBe(UNAVAILABLE_BODY);
    expect(recordedCalls.length).toBe(0);
  });
});

describe('legacy 2xx-only sink semantics (no resend, no idempotency claim)', () => {
  test('2xx from sink → delivered', async () => {
    sinkBehavior = () => Promise.resolve(new Response('ok', { status: 200 }));
    const res = await relayPost(makeWireBody());
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(DELIVERED_BODY);
    expect(recordedCalls.length).toBe(1);
  });

  test('204 (2xx boundary) → delivered', async () => {
    sinkBehavior = () => Promise.resolve(new Response(null, { status: 204 }));
    const res = await relayPost(makeWireBody());
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(DELIVERED_BODY);
  });

  test('3xx redirect → ambiguous, redirect never followed, exactly one sink call', async () => {
    sinkBehavior = () =>
      Promise.resolve(
        new Response('', { status: 302, headers: { location: 'https://evil.example/hook' } })
      );
    const res = await relayPost(makeWireBody());
    expect(res.status).toBe(502);
    expect(await res.text()).toBe(AMBIGUOUS_BODY);
    expect(recordedCalls.length).toBe(1);
    expect(recordedCalls[0].url).toBe(WEBHOOK_URL);
  });

  test('300 (non-2xx boundary) → ambiguous, one sink call', async () => {
    sinkBehavior = () => Promise.resolve(new Response('', { status: 300 }));
    const res = await relayPost(makeWireBody());
    expect(res.status).toBe(502);
    expect(await res.text()).toBe(AMBIGUOUS_BODY);
  });

  test('5xx from sink → ambiguous, exactly one sink call (relay never resends)', async () => {
    sinkBehavior = () => Promise.resolve(new Response('server exploded', { status: 500 }));
    const res = await relayPost(makeWireBody());
    expect(res.status).toBe(502);
    expect(await res.text()).toBe(AMBIGUOUS_BODY);
    expect(recordedCalls.length).toBe(1);
  });

  test('network error → ambiguous, raw error never surfaced', async () => {
    sinkBehavior = () => {
      throw new TypeError('getaddrinfo ENOTFOUND internal-secret-host.example');
    };
    const res = await relayPost(makeWireBody());
    expect(res.status).toBe(502);
    const body = await res.text();
    expect(body).toBe(AMBIGUOUS_BODY);
    expect(body).not.toContain('ENOTFOUND');
    expect(body).not.toContain('internal-secret-host');
    expect(recordedCalls.length).toBe(1);
  });
});

describe('posted content minimization (fixed label + sanitized receipt id only)', () => {
  test('sink payload is exactly the fixed test label plus the fixed receipt id', async () => {
    sinkBehavior = () => Promise.resolve(new Response('ok', { status: 200 }));
    await relayPost(makeWireBody());
    expect(recordedCalls.length).toBe(1);
    const init = recordedCalls[0].init as RequestInit;
    const sent = String(init.body);
    expect(sent).toBe(
      '{"text":"GRIFT-TEST document-request notify relay receipt=R-20261214-c0de"}'
    );
    const parsed = JSON.parse(sent) as { text: string };
    expect(parsed.text).not.toContain('example.test');
    expect(parsed.text).not.toContain('Fixture Requester');
    expect(parsed.text).not.toContain('Fixture Company');
    expect(parsed.text).not.toContain('@');
  });

  test('sink request: POST to the pinned URL, redirect manual, sender headers never forwarded', async () => {
    sinkBehavior = () => Promise.resolve(new Response('ok', { status: 200 }));
    await relayPost(makeWireBody());
    expect(recordedCalls.length).toBe(1);
    const init = recordedCalls[0].init as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(recordedCalls[0].url).toBe(WEBHOOK_URL);
    expect(init.method).toBe('POST');
    expect(init.redirect).toBe('manual');
    expect(init.signal).toBeDefined();
    expect(AbortSignal.timeout(SINK_FETCH_TIMEOUT_MS).constructor).toBe(init.signal?.constructor);
    expect(headers).toEqual({ 'content-type': 'application/json' });
    expect(headers['x-document-request-notify-secret']).toBeUndefined();
    expect(headers['x-grift-idempotency-key']).toBeUndefined();
  });

  test('responses are fixed JSON with no-store', async () => {
    sinkBehavior = () => Promise.resolve(new Response('ok', { status: 200 }));
    const res = await relayPost(makeWireBody());
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
  });
});

describe('no logging of request, secret, or data', () => {
  test('handler writes nothing to console on any path', async () => {
    const levels = ['log', 'info', 'warn', 'error', 'debug', 'trace'] as const;
    const seen: unknown[][] = [];
    const originals = new Map<string, unknown>();
    const consoleRecord = console as unknown as Record<string, unknown>;
    for (const level of levels) {
      originals.set(level, consoleRecord[level]);
      consoleRecord[level] = (...args: unknown[]) => {
        seen.push(args);
      };
    }
    try {
      sinkBehavior = () => Promise.resolve(new Response('ok', { status: 200 }));
      await relayPost(makeWireBody());
      sinkBehavior = () => Promise.resolve(new Response('err', { status: 500 }));
      await relayPost(makeWireBody());
      sinkBehavior = () => {
        throw new TypeError('network down');
      };
      await relayPost(makeWireBody());
      await relayPost(makeWireBody(), { secret: null });
      await relayPost(makeWireBody({}, { email: 'real@example.com' }));
      await relayPost(makeWireBody(), {
        env: makeEnv({ GRIFT_SLACK_WEBHOOK_URL: undefined }),
      });
      await relayPost(makeWireBody({}, { name: 'x'.repeat(9000) }));
    } finally {
      for (const [level, original] of originals) {
        consoleRecord[level] = original;
      }
    }
    expect(seen.length).toBe(0);
  });
});
