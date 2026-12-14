/** 通知 sink が実装できる場合のみ使う契約（未実装 sink では fail-closed）。 */
export const DOCUMENT_REQUEST_NOTIFY_CONTRACT_V1 = 'grift-document-request-notify-v1' as const;

export type DocumentRequestSinkContract = 'none' | 'v1';

export type DocumentRequestSinkOutcome = 'accepted' | 'duplicate';

/** v1: POST が 2xx のとき body に含める。duplicate は同一 idempotency key の再送。 */
export interface DocumentRequestNotifySinkResponseV1 {
  contract: typeof DOCUMENT_REQUEST_NOTIFY_CONTRACT_V1;
  outcome: DocumentRequestSinkOutcome;
  idempotency_key: string;
}

export const DOCUMENT_REQUEST_IDEMPOTENT_RETRY_WINDOW_SEC = 3600;

export interface DefiniteSinkAcceptance {
  acceptance: 'definite';
  contract: DocumentRequestSinkContract;
  outcome?: DocumentRequestSinkOutcome;
  idempotencyKey: string;
}

export function parseNotifySinkResponse(
  receiptId: string,
  bodyText: string
): Pick<DefiniteSinkAcceptance, 'contract' | 'outcome'> {
  try {
    const json = JSON.parse(bodyText) as DocumentRequestNotifySinkResponseV1;
    if (
      json?.contract === DOCUMENT_REQUEST_NOTIFY_CONTRACT_V1 &&
      (json.outcome === 'accepted' || json.outcome === 'duplicate') &&
      json.idempotency_key === receiptId
    ) {
      return { contract: 'v1', outcome: json.outcome };
    }
  } catch {
    /* legacy / 非 JSON */
  }
  return { contract: 'none' };
}

export function isIdempotentRetryAllowed(
  sinkContract: DocumentRequestSinkContract,
  sinkAckAt: string | null,
  now = Date.now()
): boolean {
  if (sinkContract !== 'v1' || !sinkAckAt) return false;
  const ackMs = Date.parse(`${sinkAckAt.replace(' ', 'T')}Z`);
  if (Number.isNaN(ackMs)) return false;
  return now - ackMs <= DOCUMENT_REQUEST_IDEMPOTENT_RETRY_WINDOW_SEC * 1000;
}
