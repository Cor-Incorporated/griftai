export const INTERNAL_ACK_CONTRACT = 'grift-document-request-internal-schedule-ack-v1' as const;

export type InternalScheduleAckBody = {
  contract: typeof INTERNAL_ACK_CONTRACT;
  status: 'delivered';
  receipt_id: string;
};

export function parseInternalScheduleAck(
  expectedReceiptId: string,
  rawText: string
): InternalScheduleAckBody {
  let json: unknown;
  try {
    json = JSON.parse(rawText) as unknown;
  } catch {
    throw new Error('internal_notify_ack_invalid');
  }
  if (typeof json !== 'object' || json === null) {
    throw new Error('internal_notify_ack_invalid');
  }
  const body = json as Record<string, unknown>;
  if (body.contract !== INTERNAL_ACK_CONTRACT) {
    throw new Error('internal_notify_ack_mismatch');
  }
  if (body.status !== 'delivered') {
    throw new Error('internal_notify_ack_mismatch');
  }
  if (body.receipt_id !== expectedReceiptId) {
    throw new Error('internal_notify_ack_receipt_mismatch');
  }
  return body as InternalScheduleAckBody;
}
