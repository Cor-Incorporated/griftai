import type { RelayEnv } from './env';

const SECRET_HEADER = 'x-document-request-notify-secret';
const SECRET_MIN_LENGTH = 32;
const SECRET_MAX_LENGTH = 512;
const PRINTABLE_ASCII = /^[\x21-\x7E]+$/;

/**
 * Mechanical entropy gate: length plus character-class diversity.
 * Real entropy must come from the approved secret generator (README).
 * A configured secret that fails this gate authenticates nobody (fail closed).
 */
export function isHighEntropySecret(value: string | undefined): value is string {
  if (typeof value !== 'string') return false;
  if (value.length < SECRET_MIN_LENGTH || value.length > SECRET_MAX_LENGTH) return false;
  if (!PRINTABLE_ASCII.test(value)) return false;
  const classes = new Set<string>();
  for (const char of value) {
    if (char >= 'a' && char <= 'z') classes.add('lower');
    else if (char >= 'A' && char <= 'Z') classes.add('upper');
    else if (char >= '0' && char <= '9') classes.add('digit');
    else classes.add('other');
  }
  return classes.size >= 3;
}

/**
 * Fixed-work comparison: the loop length depends only on the configured
 * secret's length, and a missing header burns the same loop with an empty
 * value, so response timing does not distinguish missing / wrong secrets.
 * (Header lookup itself is not constant-time; only the comparison is.)
 */
function fixedTimeEqual(presented: string, expected: string): boolean {
  let diff = presented.length ^ expected.length;
  for (let i = 0; i < expected.length; i += 1) {
    const presentedCode = i < presented.length ? presented.charCodeAt(i) : 0;
    diff |= presentedCode ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Fail-closed check of the sender wire secret header
 * (`x-document-request-notify-secret` — the exact header the tracked Grift
 * sender emits). Returns a bare boolean: the caller emits the single generic
 * 401 (same status, same body, same headers) for every failure mode, so
 * nothing about the configured secret is leaked.
 *
 * The old r20 `Authorization: Bearer` scheme is simply never read: a request
 * that carries only it fails closed.
 */
export function authenticate(request: Request, env: RelayEnv): boolean {
  const configured = env.GRIFT_SLACK_RELAY_SECRET;
  if (!isHighEntropySecret(configured)) return false;
  const presented = request.headers.get(SECRET_HEADER) ?? '';
  if (presented.length > SECRET_MAX_LENGTH) return false;
  return fixedTimeEqual(presented, configured);
}
