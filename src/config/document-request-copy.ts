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
    consentAfter:
      'に同意し、資料のリンクをメールで受け取ることと、資料に関するご連絡を受けることに同意します。',
    msgSuccess: '受け付けました。受付ID:',
    msgDuplicate: 'すでに受け付け済みです。受付ID:',
    msgUncertain: '送信できませんでした。時間をおいて再度お試しください。',
    msgErrorName: 'お名前を入力してください。',
    msgErrorEmail: 'メールアドレスを確認してください。',
    msgErrorConsent: 'プライバシーポリシーへの同意が必要です。',
    msgErrorInvalid: '入力内容を確認してください。',
    msgErrorDelivery:
      '受け付けましたが、資料を表示できませんでした。時間をおいて再度お試しください。受付ID:',
    msgExpired: 'このリンクは使えなくなりました。もう一度ご入力ください。',
    msgUnavailable: '資料を表示できませんでした。時間をおいて再度お試しください。',
    downloadAgain: '資料をダウンロード（PDF）',
    backToMaterials: '資料のページを開く',
    msgMail: '7日間使えるリンクを、ご入力のメールアドレスにもお送りします。',
    confirmLead: '下のボタンを押すと、PDFをダウンロードします。',
    confirmButton: '資料をダウンロードする',
  },
  en: {
    formTitle: 'Download the deck',
    submit: 'Submit and get the PDF',
    name: 'Name (required)',
    email: 'Email (required)',
    company: 'Company (optional)',
    consentBefore: 'I agree to the ',
    consentLink: 'Privacy Policy',
    consentAfter:
      ', to receive the document link by email, and to be contacted about this document.',
    msgSuccess: 'Received. Reference:',
    msgDuplicate: 'Already received. Reference:',
    msgUncertain: 'Could not submit. Please try again later.',
    msgErrorName: 'Please enter your name.',
    msgErrorEmail: 'Please check your email address.',
    msgErrorConsent: 'Privacy consent is required.',
    msgErrorInvalid: 'Please check your input.',
    msgErrorDelivery:
      'We received your request but could not load the PDF. Please try again later. Reference:',
    msgExpired: 'This link is no longer valid. Please submit the form again.',
    msgUnavailable: 'We could not load the PDF. Please try again later.',
    downloadAgain: 'Download the PDF',
    backToMaterials: 'Open the product guide page',
    msgMail: 'We will also email you a link that works for 7 days.',
    confirmLead: 'Press the button below to download the PDF.',
    confirmButton: 'Download the PDF',
  },
} as const satisfies Record<DocumentRequestLocale, Record<string, string>>;

export function documentRequestCopy(
  locale: string
): (typeof DOCUMENT_REQUEST_COPY)[DocumentRequestLocale] {
  return locale === 'en' ? DOCUMENT_REQUEST_COPY.en : DOCUMENT_REQUEST_COPY.ja;
}
