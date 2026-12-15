/**
 * Strict Slack webhook pinning and the legacy 2xx-only sink post.
 * The URL comes only from env (admin-pinned); the request can never
 * override it. Redirects are never followed; the sink body is never
 * read, logged, or surfaced.
 */

const WEBHOOK_HOST = 'hooks.slack.com';
const WEBHOOK_PATH_PATTERN = /^\/services\/[A-Za-z0-9/_-]{1,200}$/;
const WEBHOOK_MAX_LENGTH = 512;

/** Single bounded attempt to the pinned sink (no retries). */
export const SINK_FETCH_TIMEOUT_MS = 10_000;

export function validateWebhookUrl(raw: string | undefined): string | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > WEBHOOK_MAX_LENGTH) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (url.hostname !== WEBHOOK_HOST) return null;
  if (url.port !== '') return null;
  if (url.username !== '' || url.password !== '') return null;
  if (url.search !== '' || url.hash !== '') return null;
  if (!WEBHOOK_PATH_PATTERN.test(url.pathname)) return null;
  return url.toString();
}

export type SinkOutcome = { readonly delivered: boolean };

/**
 * Legacy 2xx-only sink semantics: delivered iff the webhook answers 2xx.
 * Non-2xx, redirects, and network errors are all uncertain wire — the
 * caller must mark them ambiguous and must not resend. Exactly one
 * attempt: the relay itself never retries. No durable idempotency is
 * claimed or implemented here (README).
 */
export async function postToSlackSink(webhookUrl: string, payload: string): Promise<SinkOutcome> {
  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload,
      redirect: 'manual',
      signal: AbortSignal.timeout(SINK_FETCH_TIMEOUT_MS),
    });
    const delivered = response.status >= 200 && response.status <= 299;
    await drainBody(response);
    return { delivered };
  } catch {
    return { delivered: false };
  }
}

async function drainBody(response: Response): Promise<void> {
  try {
    await response.body?.cancel();
  } catch {
    // Never surfaced: no raw errors in responses or logs.
  }
}
