import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../functions/api/cron/document-request-internal-schedule';
import {
  createStrictInternalScheduleFakeReceiver,
  FAKE_INTERNAL_SCHEDULE_RECEIVER_URL,
} from '../../src/lib/document-request/internalScheduleFakeReceiver';
import { resolveInternalScheduleD1 } from '../../src/lib/document-request/internalScheduleDbBinding';
import { wrapInternalScheduleDatabase } from '../../src/lib/document-request/internalScheduleDatabase';
import {
  deliverInternalScheduleReceipt,
  runInternalScheduleTick,
} from '../../src/lib/document-request/internalScheduleLane';
import { INTERNAL_SYNTHETIC_PROVENANCE } from '../../src/lib/document-request/internalScheduleProvenance';
import { createMemoryD1Binding } from '../helpers/documentRequestSqlite';

const SYNTH_ACTIVE = 'R-20261215-d731';
const CUSTOMER_PENDING = 'R-20261215-e731';
const CUSTOMER_INFLIGHT = 'R-20261215-f731';

const CRON_SECRET = 'vitest-internal-schedule-cron-fixture';

function synthJson() {
  return JSON.stringify({ synthetic_lane: INTERNAL_SYNTHETIC_PROVENANCE });
}

function activeEnv(receiver: ReturnType<typeof createStrictInternalScheduleFakeReceiver>) {
  return {
    DOCUMENT_REQUEST_INTERNAL_SCHEDULE_ENABLED: 'true',
    DOCUMENT_REQUEST_INTERNAL_SCHEDULE_MODE: 'confirmed',
    DOCUMENT_REQUEST_INTERNAL_ALLOW_RECEIPTS: SYNTH_ACTIVE,
    DOCUMENT_REQUEST_INTERNAL_SYNTHETIC_PROVENANCE: INTERNAL_SYNTHETIC_PROVENANCE,
    DOCUMENT_REQUEST_INTERNAL_NOTIFY: { fetch: receiver.fetchImpl },
    DOCUMENT_REQUEST_INTERNAL_NOTIFY_SECRET: receiver.secret,
  };
}

async function seedSyntheticInternal(db: ReturnType<typeof wrapInternalScheduleDatabase>) {
  await db.tryInsertIntake({
    idempotencyKey: 'ik-internal-schedule-synth',
    receiptId: SYNTH_ACTIVE,
    submissionJson: synthJson(),
  });
  await db.insertNotificationPending(SYNTH_ACTIVE);
}

async function seedCustomerBatch(batchDb: ReturnType<typeof wrapInternalScheduleDatabase>) {
  await batchDb.tryInsertIntake({
    idempotencyKey: 'ik-internal-schedule-customer',
    receiptId: CUSTOMER_PENDING,
    submissionJson: JSON.stringify({ name: 'Customer', email: 'c@example.com' }),
  });
  await batchDb.insertNotificationPending(CUSTOMER_PENDING);
  await batchDb.tryInsertIntake({
    idempotencyKey: 'ik-internal-schedule-inflight',
    receiptId: CUSTOMER_INFLIGHT,
    submissionJson: JSON.stringify({ name: 'Old', email: 'old@example.com' }),
  });
  await batchDb.insertNotificationPending(CUSTOMER_INFLIGHT);
  await batchDb.tryBeginNotificationDelivery(CUSTOMER_INFLIGHT);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('document-request internal schedule lane（専用 DB・strict ack）', () => {
  it('resolveInternalScheduleD1: DOCUMENT_REQUEST_DB 単体では解決しない', () => {
    const { binding } = createMemoryD1Binding();
    expect(resolveInternalScheduleD1({ DOCUMENT_REQUEST_DB: binding }).ok).toBe(false);
  });

  it('内部 DB 未設定 → 503、batch ストアへ write なし', async () => {
    const batch = createMemoryD1Binding();
    const batchDb = wrapInternalScheduleDatabase(batch.binding);
    await seedCustomerBatch(batchDb);
    const before = await batchDb.getNotificationDeliveryMeta(CUSTOMER_INFLIGHT);

    const receiver = createStrictInternalScheduleFakeReceiver('internal-schedule-test-secret');
    const res = await onRequestPost({
      request: new Request('https://griftai.test/api/cron/document-request-internal-schedule', {
        method: 'POST',
        headers: { authorization: `Bearer ${CRON_SECRET}` },
      }),
      env: {
        DOCUMENT_REQUEST_DB: batch.binding,
        DOCUMENT_REQUEST_CRON_SECRET: CRON_SECRET,
        ...activeEnv(receiver),
      },
    });
    expect(res.status).toBe(503);
    const after = await batchDb.getNotificationDeliveryMeta(CUSTOMER_INFLIGHT);
    expect(after?.last_error).toBe(before?.last_error);
    expect(receiver.posts).toHaveLength(0);
  });

  it('internal DB のみ駆動、batch 行は保全', async () => {
    const batch = createMemoryD1Binding();
    const batchDb = wrapInternalScheduleDatabase(batch.binding);
    await seedCustomerBatch(batchDb);

    const internal = createMemoryD1Binding();
    const internalDb = wrapInternalScheduleDatabase(internal.binding);
    await seedSyntheticInternal(internalDb);

    const receiver = createStrictInternalScheduleFakeReceiver('internal-schedule-test-secret');
    const res = await onRequestPost({
      request: new Request('https://griftai.test/api/cron/document-request-internal-schedule', {
        method: 'POST',
        headers: { authorization: `Bearer ${CRON_SECRET}` },
      }),
      env: {
        DOCUMENT_REQUEST_DB: batch.binding,
        DOCUMENT_REQUEST_INTERNAL_SCHEDULE_DB: internal.binding,
        DOCUMENT_REQUEST_CRON_SECRET: CRON_SECRET,
        ...activeEnv(receiver),
      },
    });
    expect(res.status).toBe(200);
    expect(await internalDb.getNotificationStatus(SYNTH_ACTIVE)).toBe('queued');
    expect(await batchDb.getNotificationStatus(CUSTOMER_PENDING)).toBe('pending');
    expect((await batchDb.getNotificationDeliveryMeta(CUSTOMER_INFLIGHT))?.last_error).toBe(
      'inflight'
    );
    expect(receiver.posts).toHaveLength(1);
  });

  it('scoped recovery: 対象外の inflight は解除しない', async () => {
    const { binding } = createMemoryD1Binding();
    const db = wrapInternalScheduleDatabase(binding);
    await seedSyntheticInternal(db);
    await db.tryInsertIntake({
      idempotencyKey: 'ik-unmarked',
      receiptId: CUSTOMER_PENDING,
      submissionJson: JSON.stringify({ name: 'x' }),
    });
    await db.insertNotificationPending(CUSTOMER_PENDING);
    await db.tryBeginNotificationDelivery(SYNTH_ACTIVE);
    await db.tryBeginNotificationDelivery(CUSTOMER_PENDING);

    const synthRecovered = await db.recoverStaleInflightForReceipt(SYNTH_ACTIVE, 0);
    expect(synthRecovered).toBeGreaterThanOrEqual(0);
    expect((await db.getNotificationDeliveryMeta(CUSTOMER_PENDING))?.last_error).toBe('inflight');
  });

  it('並列 tick → POST は 1 回', async () => {
    const { binding } = createMemoryD1Binding();
    const db = wrapInternalScheduleDatabase(binding);
    await seedSyntheticInternal(db);
    const receiver = createStrictInternalScheduleFakeReceiver('internal-schedule-test-secret');
    const env = {
      DOCUMENT_REQUEST_INTERNAL_SCHEDULE_DB: binding,
      ...activeEnv(receiver),
    };
    await Promise.all([runInternalScheduleTick({ db, env }), runInternalScheduleTick({ db, env })]);
    expect(receiver.posts).toHaveLength(1);
  });

  it('legacy 2xx は strict ack 不一致で ambiguous', async () => {
    const { binding } = createMemoryD1Binding();
    const db = wrapInternalScheduleDatabase(binding);
    await seedSyntheticInternal(db);
    const receiver = createStrictInternalScheduleFakeReceiver('internal-schedule-test-secret');
    receiver.setAckMode('legacy_2xx');
    await runInternalScheduleTick({
      db,
      env: { DOCUMENT_REQUEST_INTERNAL_SCHEDULE_DB: binding, ...activeEnv(receiver) },
    });
    const meta = await db.getNotificationDeliveryMeta(SYNTH_ACTIVE);
    expect(meta?.status).toBe('ambiguous');
    expect(meta?.last_error).toBe('internal_notify_ack_mismatch');
  });

  it('ack の receipt_id 不一致', async () => {
    const { binding } = createMemoryD1Binding();
    const db = wrapInternalScheduleDatabase(binding);
    await seedSyntheticInternal(db);
    const receiver = createStrictInternalScheduleFakeReceiver('internal-schedule-test-secret');
    receiver.setAckMode('wrong_receipt');
    await runInternalScheduleTick({
      db,
      env: { DOCUMENT_REQUEST_INTERNAL_SCHEDULE_DB: binding, ...activeEnv(receiver) },
    });
    const meta = await db.getNotificationDeliveryMeta(SYNTH_ACTIVE);
    expect(meta?.last_error).toBe('internal_notify_ack_receipt_mismatch');
  });

  it('timeout → internal_notify_timeout', async () => {
    const { binding } = createMemoryD1Binding();
    const db = wrapInternalScheduleDatabase(binding);
    await seedSyntheticInternal(db);
    const receiver = createStrictInternalScheduleFakeReceiver('internal-schedule-test-secret');
    const slowFetch: typeof fetch = (_input, init) =>
      new Promise((resolve, reject) => {
        const t = setTimeout(() => resolve(new Response('{}', { status: 200 })), 80);
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(t);
          const err = new Error('Aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    await deliverInternalScheduleReceipt(
      db,
      SYNTH_ACTIVE,
      {
        url: FAKE_INTERNAL_SCHEDULE_RECEIVER_URL,
        secret: receiver.secret,
        fetchImpl: slowFetch,
        timeoutMs: 5,
      },
      { claim: true }
    );
    expect((await db.getNotificationDeliveryMeta(SYNTH_ACTIVE))?.last_error).toBe(
      'internal_notify_timeout'
    );
  });

  it('レーン無効時は write なし', async () => {
    const { binding } = createMemoryD1Binding();
    const db = wrapInternalScheduleDatabase(binding);
    await seedSyntheticInternal(db);
    await db.tryBeginNotificationDelivery(SYNTH_ACTIVE);
    const receiver = createStrictInternalScheduleFakeReceiver('internal-schedule-test-secret');
    await runInternalScheduleTick({
      db,
      env: {
        DOCUMENT_REQUEST_INTERNAL_SCHEDULE_DB: binding,
        DOCUMENT_REQUEST_INTERNAL_SCHEDULE_ENABLED: 'false',
      },
    });
    expect((await db.getNotificationDeliveryMeta(SYNTH_ACTIVE))?.last_error).toBe('inflight');
    expect(receiver.posts).toHaveLength(0);
  });
});
