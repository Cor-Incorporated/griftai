import { INTERNAL_ACK_CONTRACT } from './internalScheduleAck';
import {
  INTERNAL_WIRE_CONTRACT,
  assertInternalWireHasNoPii,
  type InternalScheduleWireBody,
} from './internalScheduleWire';

export const FAKE_INTERNAL_SCHEDULE_RECEIVER_URL =
  'https://grift-document-request-internal-schedule.internal.test/notify';

export function createStrictInternalScheduleFakeReceiver(secret: string) {
  const posts: InternalScheduleWireBody[] = [];
  let ackMode: 'exact' | 'wrong_receipt' | 'legacy_2xx' = 'exact';

  const fetchImpl: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof Request ? input.url : '';
    if (url !== FAKE_INTERNAL_SCHEDULE_RECEIVER_URL) {
      return new Response(JSON.stringify({ error: 'forbidden_target' }), { status: 403 });
    }
    if (url.includes('hooks.slack.com')) {
      return new Response(JSON.stringify({ error: 'forbidden_host' }), { status: 403 });
    }
    const hdr =
      init?.headers instanceof Headers
        ? init.headers.get('x-document-request-internal-schedule-secret')
        : (init?.headers as Record<string, string> | undefined)?.[
            'x-document-request-internal-schedule-secret'
          ];
    if (hdr !== secret) {
      return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401 });
    }
    const raw = init?.body ?? (input instanceof Request ? await input.text() : undefined);
    let body: InternalScheduleWireBody;
    try {
      body = JSON.parse(String(raw)) as InternalScheduleWireBody;
    } catch {
      return new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400 });
    }
    try {
      assertInternalWireHasNoPii(body as unknown as Record<string, unknown>);
    } catch {
      return new Response(JSON.stringify({ error: 'invalid_request' }), { status: 400 });
    }
    if (
      body.contract !== INTERNAL_WIRE_CONTRACT ||
      body.lane !== 'production-internal' ||
      body.document_id !== 'grift-cli-overview' ||
      body.locale !== 'ja' ||
      body.entry_path !== '/contact/'
    ) {
      return new Response(JSON.stringify({ error: 'wire_mismatch' }), { status: 400 });
    }
    posts.push(body);
    if (ackMode === 'legacy_2xx') {
      return new Response(JSON.stringify({ status: 'delivered' }), { status: 200 });
    }
    const ackReceipt = ackMode === 'wrong_receipt' ? 'R-wrong-receipt' : body.receipt_id;
    return new Response(
      JSON.stringify({
        contract: INTERNAL_ACK_CONTRACT,
        status: 'delivered',
        receipt_id: ackReceipt,
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    );
  };

  return {
    fetchImpl,
    posts,
    url: FAKE_INTERNAL_SCHEDULE_RECEIVER_URL,
    secret,
    setAckMode(mode: 'exact' | 'wrong_receipt' | 'legacy_2xx') {
      ackMode = mode;
    },
  };
}
