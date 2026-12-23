/**
 * サーバが返す短いページ。JavaScript を使わない送信の結果と、リンクが使えなかったときの案内に使う。
 */
import { documentRequestCopy, type DocumentRequestLocale } from '@/config/document-request-copy';

const escapeHtml = (value: string): string =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c
  );

export interface MessagePage {
  locale: DocumentRequestLocale;
  message: string;
  status: number;
  headers?: Record<string, string>;
  /** 資料の期限つきの URL。無いときは、資料のページへ戻るリンクだけを出す。 */
  downloadUrl?: string | null;
}

export function messagePage({
  locale,
  message,
  status,
  headers,
  downloadUrl,
}: MessagePage): Response {
  const copy = documentRequestCopy(locale);
  const materials = locale === 'en' ? '/en/materials/' : '/materials/';
  const download = downloadUrl
    ? `<p><a href="${escapeHtml(downloadUrl)}">${escapeHtml(copy.downloadAgain)}</a></p>`
    : '';
  return new Response(
    `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(copy.formTitle)} - Grift</title>
<style>body{margin:0 auto;max-width:40rem;padding:3rem 1.25rem;font:1rem/1.8 "Noto Sans JP",system-ui,sans-serif;color:#1c1917;background:#fff}h1{font-size:1.25rem}a{color:#1a4da0}</style>
</head>
<body>
<main>
<h1>${escapeHtml(message)}</h1>
${download}<p><a href="${materials}">${escapeHtml(copy.backToMaterials)}</a></p>
</main>
</body>
</html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', ...headers } }
  );
}
