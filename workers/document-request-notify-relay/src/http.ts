/**
 * Fixed generic responses. Every body is a compile-time constant:
 * no raw errors, no request data, no URLs, no tokens, ever.
 */

const JSON_HEADERS: Record<string, string> = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

function jsonResponse(
  status: number,
  body: string,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(body, { status, headers: { ...JSON_HEADERS, ...extraHeaders } });
}

export const relayResponses = {
  notFound: (): Response => jsonResponse(404, '{"error":"not_found"}'),
  methodNotAllowed: (): Response => jsonResponse(405, '{"error":"method_not_allowed"}'),
  /** Generic secret-header auth failure (no scheme advertised: the relay
   *  authenticates a custom header, not an HTTP auth scheme). */
  unauthorized: (): Response => jsonResponse(401, '{"error":"unauthorized"}'),
  invalidRequest: (): Response => jsonResponse(400, '{"error":"invalid_request"}'),
  unavailable: (): Response => jsonResponse(500, '{"error":"relay_unavailable"}'),
  /**
   * Delivered (legacy 2xx-only semantics). The body intentionally contains
   * no v1 notify-contract fields: under the tracked sender's
   * parseNotifySinkResponse this parses as contract "none" — the only honest
   * claim, because this relay has no durable idempotency store and must
   * never answer with grift-document-request-notify-v1 (README §2.1).
   */
  delivered: (): Response => jsonResponse(200, '{"status":"delivered"}'),
  /** Uncertain wire: caller must mark ambiguous and must not resend. */
  ambiguous: (): Response => jsonResponse(502, '{"status":"ambiguous"}'),
} as const;
