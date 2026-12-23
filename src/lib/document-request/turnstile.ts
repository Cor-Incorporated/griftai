/**
 * ボットの確認（Cloudflare Turnstile）。通った請求にだけ、自動返信のメールを送る。
 * 通らなくても受付と画面での受け渡しは止めないので、結果は真偽だけを返す。
 */
import { TURNSTILE_ACTION } from '@/config/document-request';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TIMEOUT_MS = 5_000;
const MAX_TOKEN_LENGTH = 2048;

export async function passedBotCheck(
  secret: string | undefined,
  token: unknown,
  request: Request
): Promise<boolean> {
  if (!secret || typeof token !== 'string' || !token || token.length > MAX_TOKEN_LENGTH) {
    return false;
  }
  const form = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) form.set('remoteip', ip);
  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await response.json()) as {
      success?: unknown;
      action?: unknown;
      hostname?: unknown;
    };
    // 同じウィジェットを使う cor-jp.com や、別の入口で取ったトークンは受け取らない。
    return (
      data.success === true &&
      data.action === TURNSTILE_ACTION &&
      data.hostname === new URL(request.url).hostname
    );
  } catch {
    console.error('document-request:bot_check_unavailable');
    return false;
  }
}
