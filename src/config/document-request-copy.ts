/** 資料請求フォームの表示文言（日本語・英語）。投資家版には使わない。 */
export type DocumentRequestLocale = 'ja' | 'en';

export const DOCUMENT_REQUEST_COPY = {
  ja: {
    formTitle: '資料をダウンロードする',
    submit: '送信して PDF を取得する',
    name: 'お名前（必須）',
    email: 'メールアドレス（必須）',
    company: '会社名（任意）',
    consentBefore: '',
    consentLink: 'プライバシーポリシー',
    consentAfter: 'に同意のうえ、資料の提供を受けます。',
    msgSuccess: '受け付けました。受付ID:',
    msgDuplicate: 'すでに受け付け済みです。受付ID:',
    msgNotifyPending: '（社内通知は後で再送します）',
    msgUncertain: '送信できませんでした。時間をおいて再度お試しください。',
    msgErrorName: 'お名前を入力してください。',
    msgErrorEmail: 'メールアドレスを確認してください。',
    msgErrorConsent: 'プライバシーポリシーへの同意が必要です。',
    msgErrorInvalid: '入力内容を確認してください。',
  },
  en: {
    formTitle: 'Download the deck',
    submit: 'Submit and get the PDF',
    name: 'Name (required)',
    email: 'Email (required)',
    company: 'Company (optional)',
    consentBefore: 'I agree to the ',
    consentLink: 'Privacy Policy',
    consentAfter: ' and to receive this document.',
    msgSuccess: 'Received. Reference:',
    msgDuplicate: 'Already received. Reference:',
    msgNotifyPending: '(Internal notification will be retried later.)',
    msgUncertain: 'Could not submit. Please try again later.',
    msgErrorName: 'Please enter your name.',
    msgErrorEmail: 'Please check your email address.',
    msgErrorConsent: 'Privacy consent is required.',
    msgErrorInvalid: 'Please check your input.',
  },
} as const satisfies Record<DocumentRequestLocale, Record<string, string>>;

export function documentRequestCopy(
  locale: string
): (typeof DOCUMENT_REQUEST_COPY)[DocumentRequestLocale] {
  return locale === 'en' ? DOCUMENT_REQUEST_COPY.en : DOCUMENT_REQUEST_COPY.ja;
}
