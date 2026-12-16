/**
 * The only content ever sent to Slack: the fixed test label plus the
 * sanitized receipt id. Email, name, and company are validated for shape
 * by the gate and then never used. No caller-controlled text, no channel
 * override (the channel is a property of the admin-pinned webhook).
 */

export const FIXED_TEST_LABEL = 'GRIFT-TEST document-request notify relay';

export function buildSlackMessage(sanitizedReceiptId: string): string {
  return `${FIXED_TEST_LABEL} receipt=${sanitizedReceiptId}`;
}

export function buildSlackPayload(sanitizedReceiptId: string): string {
  return JSON.stringify({ text: buildSlackMessage(sanitizedReceiptId) });
}
