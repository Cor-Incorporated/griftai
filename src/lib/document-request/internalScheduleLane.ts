import type { InternalScheduleDatabase } from './internalScheduleDatabase';
import {
  resolveInternalScheduleConfig,
  type InternalScheduleBindingEnv,
} from './internalScheduleBinding';
import { categorizeInternalNotifyError } from './internalScheduleErrors';
import {
  INTERNAL_SYNTHETIC_PROVENANCE,
  parseSyntheticIntakeMarker,
} from './internalScheduleProvenance';
import {
  buildInternalScheduleWireBody,
  postInternalScheduleWire,
  type InternalSchedulePostConfig,
} from './internalScheduleWire';

export const INTERNAL_SCHEDULE_INFLIGHT_STALE_SEC = 120;

export type InternalScheduleTickEnv = InternalScheduleBindingEnv;

export type InternalScheduleTickResult = {
  ok: true;
  lane: 'production-internal';
  active: boolean;
  reason: string;
  allowCount?: number;
  recoveredInflight: number;
  processed: number;
  queued: number;
  target: string | null;
  outcome: InternalDeliverOutcome | null;
};

export type InternalDeliverOutcome =
  | 'queued'
  | 'missing'
  | 'already'
  | 'held_ambiguous'
  | 'held_after_wire'
  | 'held_inflight'
  | 'claim_lost'
  | 'stamp_lost'
  | 'ambiguous'
  | 'pending';

function nowSqlite(now: () => number): string {
  return new Date(now()).toISOString().slice(0, 19).replace('T', ' ');
}

export async function validateAllowlistSyntheticProvenance(
  db: InternalScheduleDatabase,
  allow: readonly string[]
): Promise<{ ok: true } | { ok: false; reason: string; receiptId: string }> {
  for (const receiptId of allow) {
    const row = await db.getIntakeByReceiptId(receiptId);
    const marker = row ? parseSyntheticIntakeMarker(row.submission_json) : null;
    if (!marker || marker.synthetic_lane !== INTERNAL_SYNTHETIC_PROVENANCE) {
      return { ok: false, reason: 'allowlist_non_synthetic', receiptId };
    }
  }
  return { ok: true };
}

export async function deliverInternalScheduleReceipt(
  db: InternalScheduleDatabase,
  receiptId: string,
  notify: InternalSchedulePostConfig,
  options: { claim: boolean; now?: () => number }
): Promise<InternalDeliverOutcome> {
  const now = options.now ?? Date.now;
  const row = await db.getIntakeByReceiptId(receiptId);
  if (!parseSyntheticIntakeMarker(row?.submission_json ?? '')) return 'missing';

  const status = await db.getNotificationStatus(receiptId);
  if (!status) return 'missing';
  if (status === 'queued') return 'already';
  if (status === 'ambiguous') return 'held_ambiguous';
  if (status !== 'pending') return 'missing';

  const meta = await db.getNotificationDeliveryMeta(receiptId);
  if (meta?.first_post_started_at) return 'held_after_wire';
  if (meta?.last_error === 'inflight') return 'held_inflight';

  if (options.claim) {
    const claimed = await db.tryBeginNotificationDelivery(receiptId);
    if (!claimed) return 'claim_lost';
  }

  const stamped = await db.tryStampFirstPostStarted(receiptId, nowSqlite(now));
  if (!stamped) {
    const again = await db.getNotificationDeliveryMeta(receiptId);
    if (again?.first_post_started_at) return 'held_after_wire';
    return 'stamp_lost';
  }

  try {
    const body = buildInternalScheduleWireBody(receiptId);
    await postInternalScheduleWire(body, notify);
    await db.markNotificationQueued(receiptId);
    return 'queued';
  } catch (err) {
    const code = categorizeInternalNotifyError(err);
    await db.markNotificationWireFailClosed(receiptId, code);
    return 'ambiguous';
  }
}

export async function runInternalScheduleTick(deps: {
  db: InternalScheduleDatabase;
  env: InternalScheduleTickEnv;
  now?: () => number;
}): Promise<InternalScheduleTickResult> {
  const now = deps.now ?? Date.now;
  const cfg = resolveInternalScheduleConfig(deps.env);

  if (!cfg.active) {
    return {
      ok: true,
      lane: 'production-internal',
      active: false,
      reason: cfg.reason,
      recoveredInflight: 0,
      processed: 0,
      queued: 0,
      target: null,
      outcome: null,
    };
  }

  const provenance = await validateAllowlistSyntheticProvenance(deps.db, cfg.allow);
  if (!provenance.ok) {
    return {
      ok: true,
      lane: 'production-internal',
      active: false,
      reason: provenance.reason,
      allowCount: cfg.allow.length,
      recoveredInflight: 0,
      processed: 0,
      queued: 0,
      target: provenance.receiptId,
      outcome: null,
    };
  }

  let processed = 0;
  let queued = 0;
  let recoveredInflight = 0;
  let target: string | null = null;
  let outcome: InternalDeliverOutcome | null = null;

  for (const receiptId of cfg.allow) {
    const status = await deps.db.getNotificationStatus(receiptId);
    if (status === 'queued') continue;
    if (status === 'ambiguous') continue;
    if (status !== 'pending') continue;
    const meta = await deps.db.getNotificationDeliveryMeta(receiptId);
    if (meta?.first_post_started_at) continue;

    recoveredInflight += await deps.db.recoverStaleInflightForReceipt(
      receiptId,
      INTERNAL_SCHEDULE_INFLIGHT_STALE_SEC
    );

    target = receiptId;
    outcome = await deliverInternalScheduleReceipt(deps.db, receiptId, cfg.notify, {
      claim: true,
      now,
    });
    processed = 1;
    if (outcome === 'queued') queued = 1;
    break;
  }

  return {
    ok: true,
    lane: 'production-internal',
    active: true,
    reason: cfg.reason,
    allowCount: cfg.allow.length,
    recoveredInflight,
    processed,
    queued,
    target,
    outcome,
  };
}
