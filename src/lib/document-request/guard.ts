/**
 * 受付 API の入口の検査。別のサイトからの送信、大きすぎる本文、短い時間の連投を断る。
 * 連投の数は実行環境ごとのメモリで数える（正確な上限ではなく、連打を抑えるため。contact-chat と同じ考え方）。
 */
const MAX_BODY_BYTES = 8 * 1024;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_TRACKED = 5000;

const recent = new Map<string, number[]>();

export function resetGuardForTests(): void {
  recent.clear();
}

/** Origin が付いているのに自分のホストでなければ断る。付かない送信（監視・手動の確認）は通す。 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin === null) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export function isRateLimited(request: Request, now: number): boolean {
  const ip = request.headers.get('cf-connecting-ip');
  if (!ip) return false;
  const hits = (recent.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (hits.length >= MAX_REQUESTS) {
    recent.set(ip, hits);
    return true;
  }
  if (recent.size >= MAX_TRACKED) recent.clear();
  recent.set(ip, [...hits, now]);
  return false;
}

/** JSON のオブジェクトだけを返す。大きすぎる・読めない・オブジェクトでない本文は null。 */
export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return null;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) return null;
    const value: unknown = JSON.parse(text);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
  } catch {
    return null;
  }
}
