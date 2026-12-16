/**
 * Environment contract for the Grift document-request Slack relay candidate.
 *
 * Both values are admin-provisioned secrets at deploy-review time.
 * They are never written to files, never logged, never echoed in responses.
 * See README.md (production approval boundary) before wiring anything real.
 */
export type RelayEnv = {
  /**
   * Shared secret required in the `x-document-request-notify-secret` header —
   * the exact header the tracked Grift sender emits (notify.ts). The same
   * value is provisioned on the Grift side as its notify secret. High entropy
   * required: 32-512 printable ASCII chars, >= 3 character classes; the relay
   * fails closed otherwise.
   */
  GRIFT_SLACK_RELAY_SECRET?: string;
  /** Slack incoming webhook URL, pinned by an admin to the private #case-call channel. */
  GRIFT_SLACK_WEBHOOK_URL?: string;
};
