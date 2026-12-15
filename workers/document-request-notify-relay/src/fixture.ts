/**
 * Exact sender-wire gate. The relay accepts exactly one request shape: the
 * wire the tracked Grift sender emits (src/lib/document-request/notify.ts;
 * provenance in README §0) carrying the designated fixed fixture tuple.
 * Every deviation is folded into a single generic 400: the caller learns
 * "invalid", never why. Ingress is limited to this scope — nothing wider
 * is accepted (README §5).
 */

const IDEMPOTENCY_KEY_HEADER = 'x-grift-idempotency-key';
const MAX_BODY_BYTES = 8192;
const RECEIPT_ID_PATTERN = /^R-\d{8}-[0-9a-f]{4}$/;

const TOP_LEVEL_FIELDS = [
  'type',
  'receipt_id',
  'document_id',
  'locale',
  'entry_path',
  'contact',
] as const;
const CONTACT_FIELDS = ['name', 'email', 'company'] as const;

/** `type` value emitted by the tracked sender. */
export const NOTIFY_TYPE = 'document_request';
/**
 * Fixed actual document id, pinned to DOCUMENT_REQUEST_ID in the tracked
 * Grift code (src/config/document-request.ts = "grift-cli-overview").
 * Requests naming any other document are rejected before any wire traffic.
 */
export const FIXED_DOCUMENT_ID = 'grift-cli-overview';
/**
 * The one receipt id accepted, in the tracked sender's format
 * (`R-YYYYMMDD-XXXX` with lowercase hex — intake.ts newReceiptId uses
 * Number.toString(16), which is always lowercase). The
 * x-grift-idempotency-key header must equal the body's receipt_id; the
 * tracked sender (notify.ts) sets it to exactly that value.
 */
export const FIXED_RECEIPT_ID = 'R-20261214-c0de';
export const FIXED_LOCALE = 'ja';
export const FIXED_ENTRY_PATH = '/contact/';
/** Designated synthetic contact; the email is a `.test`-TLD reserved address. */
export const FIXED_CONTACT = {
  name: 'Fixture Requester',
  email: 'requester-notify-fixture@example.test',
  company: 'Fixture Company LLC',
} as const;

export type SenderWireFixture = { readonly receiptId: string };

export type WireParseResult =
  | { readonly ok: true; readonly fixture: SenderWireFixture }
  | { readonly ok: false };

/** Emit-time sanitizer (defense in depth; the gate already pins the tuple). */
export function sanitizeReceiptId(raw: string): string {
  return raw.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
}

function isJsonContentType(raw: string | null): boolean {
  if (raw === null) return false;
  const mediaType = raw.split(';')[0]?.trim().toLowerCase() ?? '';
  return mediaType === 'application/json';
}

function hasExactKeys(record: Record<string, unknown>, fields: readonly string[]): boolean {
  const keys = Object.keys(record);
  if (keys.length !== fields.length) return false;
  for (const field of fields) {
    if (!Object.prototype.hasOwnProperty.call(record, field)) return false;
  }
  return true;
}

function isExactWireTuple(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (!hasExactKeys(record, TOP_LEVEL_FIELDS)) return false;
  if (record.type !== NOTIFY_TYPE) return false;
  const receipt = record.receipt_id;
  if (typeof receipt !== 'string') return false;
  if (receipt !== FIXED_RECEIPT_ID) return false;
  if (!RECEIPT_ID_PATTERN.test(receipt)) return false;
  if (record.document_id !== FIXED_DOCUMENT_ID) return false;
  if (record.locale !== FIXED_LOCALE) return false;
  if (record.entry_path !== FIXED_ENTRY_PATH) return false;
  const contact = record.contact;
  if (typeof contact !== 'object' || contact === null || Array.isArray(contact)) return false;
  const contactRecord = contact as Record<string, unknown>;
  if (!hasExactKeys(contactRecord, CONTACT_FIELDS)) return false;
  if (contactRecord.name !== FIXED_CONTACT.name) return false;
  if (contactRecord.email !== FIXED_CONTACT.email) return false;
  if (contactRecord.company !== FIXED_CONTACT.company) return false;
  return true;
}

/**
 * Strict size-bounded body read: the declared content-length is checked
 * before any buffering, and the stream itself is capped at MAX_BODY_BYTES,
 * so allocation stays bounded even when the declared length lies or is
 * absent (chunked / no header). The sink response is likewise never read
 * (webhook.ts cancels it immediately), so no unbounded allocation exists
 * anywhere in the relay.
 */
async function readBoundedBody(request: Request): Promise<string | null> {
  const declared = request.headers.get('content-length');
  if (declared !== null) {
    const declaredLength = Number(declared);
    if (
      !Number.isInteger(declaredLength) ||
      declaredLength < 0 ||
      declaredLength > MAX_BODY_BYTES
    ) {
      return null;
    }
  }
  const stream = request.body;
  if (stream === null) return null;
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value === undefined || value.length === 0) continue;
      total += value.length;
      if (total > MAX_BODY_BYTES) {
        try {
          await reader.cancel();
        } catch {
          // Swallowed on purpose: never surfaced in responses or logs.
        }
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Parse and gate the inbound request against the exact sender wire:
 * content-type, size-bounded body, JSON, the single fixed tuple, and
 * receipt header equality (x-grift-idempotency-key === body receipt_id,
 * as the tracked sender guarantees).
 */
export async function parseSenderWireRequest(request: Request): Promise<WireParseResult> {
  if (!isJsonContentType(request.headers.get('content-type'))) return { ok: false };
  const body = await readBoundedBody(request);
  if (body === null || body.length === 0) return { ok: false };
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return { ok: false };
  }
  if (!isExactWireTuple(parsed)) return { ok: false };
  const record = parsed as Record<string, unknown>;
  const receiptId = record.receipt_id as string;
  if (request.headers.get(IDEMPOTENCY_KEY_HEADER) !== receiptId) return { ok: false };
  return { ok: true, fixture: { receiptId } };
}
