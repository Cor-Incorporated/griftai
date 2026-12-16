import type { D1DatabaseLike } from './database';

export interface InternalScheduleDbEnv {
  /** Dedicated internal synthetic queue — never fallback to DOCUMENT_REQUEST_DB. */
  DOCUMENT_REQUEST_INTERNAL_SCHEDULE_DB?: D1DatabaseLike;
  DOCUMENT_REQUEST_DB?: D1DatabaseLike;
}

export type InternalScheduleDbResolution =
  | { ok: true; d1: D1DatabaseLike }
  | { ok: false; reason: 'internal_db_missing' };

export function resolveInternalScheduleD1(
  env: InternalScheduleDbEnv
): InternalScheduleDbResolution {
  const internal = env.DOCUMENT_REQUEST_INTERNAL_SCHEDULE_DB;
  if (!internal) {
    return { ok: false, reason: 'internal_db_missing' };
  }
  return { ok: true, d1: internal };
}
