export type InternalNotifyErrorCode =
  | 'internal_notify_timeout'
  | 'internal_notify_http_4xx'
  | 'internal_notify_http_5xx'
  | 'internal_notify_network'
  | 'internal_notify_abort'
  | 'internal_notify_ack_invalid'
  | 'internal_notify_ack_mismatch'
  | 'internal_notify_ack_receipt_mismatch'
  | 'internal_notify_unknown';

export function categorizeInternalNotifyError(err: unknown): InternalNotifyErrorCode {
  if (err instanceof Error) {
    if (err.name === 'AbortError' || err.message === 'internal_notify_timeout') {
      return 'internal_notify_timeout';
    }
    const m = err.message;
    if (
      m === 'internal_notify_ack_invalid' ||
      m === 'internal_notify_ack_mismatch' ||
      m === 'internal_notify_ack_receipt_mismatch'
    ) {
      return m as InternalNotifyErrorCode;
    }
    if (m === 'internal_notify_http_400' || m.startsWith('internal_notify_http_4')) {
      return 'internal_notify_http_4xx';
    }
    if (m.startsWith('internal_notify_http_5') || m === 'internal_notify_http_502') {
      return 'internal_notify_http_5xx';
    }
    if (m.startsWith('internal_notify_http_')) {
      const code = Number(m.replace('internal_notify_http_', ''));
      if (code >= 500) return 'internal_notify_http_5xx';
      if (code >= 400) return 'internal_notify_http_4xx';
    }
    if (err.name === 'TypeError') return 'internal_notify_network';
  }
  return 'internal_notify_unknown';
}
