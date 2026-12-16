import { authenticate } from './auth';
import type { RelayEnv } from './env';
import { parseSenderWireRequest, sanitizeReceiptId } from './fixture';
import { relayResponses } from './http';
import { buildSlackPayload } from './message';
import { postToSlackSink, validateWebhookUrl } from './webhook';

const ROUTE_PATH = '/notify';

/**
 * Request order (each step fails into one fixed generic response):
 * route/method -> secret header auth (fail closed) -> webhook pinning ->
 * exact sender-wire fixture gate (incl. x-grift-idempotency-key receipt
 * equality) -> single sink post -> 2xx-only verdict.
 */
export async function handleRelayRequest(request: Request, env: RelayEnv): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== ROUTE_PATH || url.search !== '') return relayResponses.notFound();
  if (request.method !== 'POST') return relayResponses.methodNotAllowed();
  if (!authenticate(request, env)) return relayResponses.unauthorized();
  const webhookUrl = validateWebhookUrl(env.GRIFT_SLACK_WEBHOOK_URL);
  if (webhookUrl === null) return relayResponses.unavailable();
  const parsed = await parseSenderWireRequest(request);
  if (!parsed.ok) return relayResponses.invalidRequest();
  const payload = buildSlackPayload(sanitizeReceiptId(parsed.fixture.receiptId));
  const outcome = await postToSlackSink(webhookUrl, payload);
  return outcome.delivered ? relayResponses.delivered() : relayResponses.ambiguous();
}

const relayWorker = {
  fetch(request: Request, env: RelayEnv): Promise<Response> {
    return handleRelayRequest(request, env);
  },
};

export default relayWorker;
