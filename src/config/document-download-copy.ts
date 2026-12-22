import type { DocumentRequestLocale } from './document-request-copy';

/** DocumentDownload セクションのリード文（顧客向け資料）。ページ数は documents.ts の実値を渡す。 */
export function documentDownloadLead(locale: string, pages: number): string {
  if (locale === 'en') {
    return `This ${pages}-page deck explains what the Grift CLI extracts from git history and what it leaves out. Submit the form below to start downloading the PDF immediately.`;
  }
  return `Grift CLIが何を取り出し、何を出さないかを${pages}ページの資料にまとめています。下のフォームから送信すると、この場で PDF の取得を開始できます。`;
}

export const DOCUMENT_DOWNLOAD_SECTION_LABEL = {
  ja: '資料ダウンロード',
  en: 'Download the deck',
} as const satisfies Record<DocumentRequestLocale, string>;

export function documentDownloadSectionLabel(locale: string): string {
  return locale === 'en' ? DOCUMENT_DOWNLOAD_SECTION_LABEL.en : DOCUMENT_DOWNLOAD_SECTION_LABEL.ja;
}
