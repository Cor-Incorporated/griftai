import type { NotificationDeliveryMeta } from './database';
import { isIdempotentRetryAllowed } from './notifyContract';

/** cron / API が根拠にする再送可否（推測しない）。 */
export type NotificationRetryState =
  | 'complete'
  | 'automated_retry_pending'
  | 'automated_retry_idempotent_v1_in_window'
  | 'manual_resolution_legacy_ambiguous'
  | 'manual_resolution_v1_window_expired';

export function classifyNotificationRetryState(
  meta: NotificationDeliveryMeta | null,
  now = Date.now()
): NotificationRetryState | 'missing' {
  if (!meta) return 'missing';
  if (meta.status === 'queued') return 'complete';
  if (meta.status === 'pending') {
    return meta.first_post_started_at
      ? 'manual_resolution_legacy_ambiguous'
      : 'automated_retry_pending';
  }
  if (meta.status !== 'ambiguous') return 'missing';

  if (meta.sink_contract !== 'v1') {
    return 'manual_resolution_legacy_ambiguous';
  }
  if (isIdempotentRetryAllowed('v1', meta.first_post_started_at, now)) {
    return 'automated_retry_idempotent_v1_in_window';
  }
  return 'manual_resolution_v1_window_expired';
}

export function automatedCronMayPost(state: NotificationRetryState): boolean {
  return state === 'automated_retry_pending';
}
