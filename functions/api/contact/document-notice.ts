import {
  retryDueApplicantMails,
  type ApplicantMailEnv,
} from '../../../src/lib/document-request/applicant-mail';
import { retryDueEmails } from '../../../src/lib/document-request/notice';

/**
 * 送り役（cor-notice-slack-relay）の 15 分ごとの定期実行が呼ぶ。届いていない通知メールと、請求した方への
 * 自動返信を送り直すだけで、受付の内容は返さない。合図の確認は、送り役と共有する SLACK_RELAY_SECRET で行う。
 */
async function isAuthorized(request: Request, secret: string | undefined): Promise<boolean> {
  const expected = (secret ?? '').trim();
  if (expected.length < 32) return false;
  const given = request.headers.get('authorization') ?? '';
  const digest = async (text: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  const [a, b] = await Promise.all([digest(given), digest(`Bearer ${expected}`)]);
  // 一致した長さが時間から分からないように、最後まで比べる。
  return a.reduce((difference, byte, index) => difference | (byte ^ b[index]), 0) === 0;
}

export async function onRequestPost(context: {
  request: Request;
  env: ApplicantMailEnv;
}): Promise<Response> {
  const { request, env } = context;
  const headers = { 'cache-control': 'no-store' };
  if (!(await isAuthorized(request, env.SLACK_RELAY_SECRET))) {
    return Response.json({ error: 'unauthorized' }, { status: 401, headers });
  }
  if (!env.DOCUMENT_REQUEST_DB) {
    return Response.json({ error: 'db_unconfigured' }, { status: 503, headers });
  }
  const now = Math.floor(Date.now() / 1000);
  // 片方が読めなくても、もう片方は送り直す。
  const [staff, applicants] = await Promise.allSettled([
    retryDueEmails(env, now),
    retryDueApplicantMails(env, now),
  ]);
  if (applicants.status === 'rejected') console.error('document-notice:applicant_retry_failed');
  if (staff.status === 'rejected') {
    console.error('document-notice:retry_failed');
    return Response.json({ error: 'retry_failed' }, { status: 500, headers });
  }
  return Response.json({ ok: true, ...staff.value }, { headers });
}
