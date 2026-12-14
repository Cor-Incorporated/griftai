/** Cron / 手動バッチ用。Bearer と relay と同系統のヘッダ名。 */
export function verifyDocumentRequestCronAuth(
  request: Request,
  env: { DOCUMENT_REQUEST_CRON_SECRET?: string }
): boolean {
  const secret = env.DOCUMENT_REQUEST_CRON_SECRET?.trim();
  if (!secret) return false;
  const auth = request.headers.get('authorization')?.trim();
  if (auth === `Bearer ${secret}`) return true;
  const header = request.headers.get('x-document-request-cron-secret')?.trim();
  return header === secret;
}
