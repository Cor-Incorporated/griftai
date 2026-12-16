import {
  INTERNAL_SYNTHETIC_PROVENANCE,
  validateProvenanceEnvValue,
} from './internalScheduleProvenance';
import type { InternalSchedulePostConfig } from './internalScheduleWire';

export const DOCUMENT_REQUEST_INTERNAL_SCHEDULE_NOTIFY_URL =
  'https://grift-document-request-internal-schedule.internal.test/notify';

export type InternalScheduleNotifyBinding = {
  fetch: typeof fetch;
};

export interface InternalScheduleBindingEnv {
  DOCUMENT_REQUEST_INTERNAL_SCHEDULE_ENABLED?: string;
  DOCUMENT_REQUEST_INTERNAL_SCHEDULE_MODE?: string;
  DOCUMENT_REQUEST_INTERNAL_ALLOW_RECEIPTS?: string;
  DOCUMENT_REQUEST_INTERNAL_SYNTHETIC_PROVENANCE?: string;
  DOCUMENT_REQUEST_INTERNAL_NOTIFY?: unknown;
  DOCUMENT_REQUEST_INTERNAL_NOTIFY_SECRET?: string;
}

export type InternalScheduleConfig =
  | { active: false; reason: string }
  | {
      active: true;
      reason: 'active';
      allow: readonly string[];
      provenance: typeof INTERNAL_SYNTHETIC_PROVENANCE;
      notify: InternalSchedulePostConfig;
    };

function isNotifyBinding(value: unknown): value is InternalScheduleNotifyBinding {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as InternalScheduleNotifyBinding).fetch === 'function'
  );
}

export function resolveInternalScheduleConfig(
  env: InternalScheduleBindingEnv
): InternalScheduleConfig {
  if (env.DOCUMENT_REQUEST_INTERNAL_SCHEDULE_ENABLED !== 'true') {
    return { active: false, reason: 'disabled' };
  }
  if (env.DOCUMENT_REQUEST_INTERNAL_SCHEDULE_MODE !== 'confirmed') {
    return { active: false, reason: 'mode_not_confirmed' };
  }
  if (!validateProvenanceEnvValue(env.DOCUMENT_REQUEST_INTERNAL_SYNTHETIC_PROVENANCE)) {
    return { active: false, reason: 'provenance_env_invalid' };
  }
  const raw = (env.DOCUMENT_REQUEST_INTERNAL_ALLOW_RECEIPTS ?? '').trim();
  if (!raw) return { active: false, reason: 'empty_allowlist' };
  const allow = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (allow.length === 0) return { active: false, reason: 'empty_allowlist' };

  if (!isNotifyBinding(env.DOCUMENT_REQUEST_INTERNAL_NOTIFY)) {
    return { active: false, reason: 'internal_binding_missing' };
  }
  const secret = env.DOCUMENT_REQUEST_INTERNAL_NOTIFY_SECRET?.trim();
  if (!secret) return { active: false, reason: 'internal_secret_missing' };

  const binding = env.DOCUMENT_REQUEST_INTERNAL_NOTIFY;
  return {
    active: true,
    reason: 'active',
    allow,
    provenance: INTERNAL_SYNTHETIC_PROVENANCE,
    notify: {
      url: DOCUMENT_REQUEST_INTERNAL_SCHEDULE_NOTIFY_URL,
      secret,
      fetchImpl: (input, init) => binding.fetch(input, init),
    },
  };
}
