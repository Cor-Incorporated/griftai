import type { DocumentRequestNotifyConfig } from './notify';

/** Service binding 経由の固定エンドポイント（公開 relay URL は使わない）。 */
export const DOCUMENT_REQUEST_NOTIFY_RELAY_URL =
  'https://grift-document-request-notify-relay.internal.test/notify';

/** Cloudflare Pages の `DOCUMENT_REQUEST_NOTIFY_RELAY` binding 相当。 */
export type DocumentRequestNotifyRelayBinding = {
  fetch: typeof fetch;
};

export interface DocumentRequestNotifyEnv {
  DOCUMENT_REQUEST_NOTIFY_URL?: string;
  DOCUMENT_REQUEST_NOTIFY_SECRET?: string;
  DOCUMENT_REQUEST_NOTIFY_RELAY?: DocumentRequestNotifyRelayBinding;
}

function isRelayBinding(value: unknown): value is DocumentRequestNotifyRelayBinding {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof (value as DocumentRequestNotifyRelayBinding).fetch === 'function'
  );
}

/**
 * 通知先設定を env から解決する。form と cron は同じ関数を使う。
 *
 * - relay binding が有効なとき: secret 必須・URL 併用は拒否・binding.fetch のみ（fail-closed）
 * - binding なし: 従来どおり DOCUMENT_REQUEST_NOTIFY_URL（secret は任意）
 */
export function documentRequestNotifyFromEnv(
  env: DocumentRequestNotifyEnv
): DocumentRequestNotifyConfig | null {
  const url = env.DOCUMENT_REQUEST_NOTIFY_URL?.trim();
  const secret = env.DOCUMENT_REQUEST_NOTIFY_SECRET?.trim();
  const relay = env.DOCUMENT_REQUEST_NOTIFY_RELAY;

  if (isRelayBinding(relay)) {
    if (url) return null;
    if (!secret) return null;
    return {
      url: DOCUMENT_REQUEST_NOTIFY_RELAY_URL,
      secret,
      fetchImpl: (input, init) => relay.fetch(input, init),
    };
  }

  if (!url) return null;
  return secret ? { url, secret } : { url };
}
