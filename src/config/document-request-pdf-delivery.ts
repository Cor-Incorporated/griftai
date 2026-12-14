import { griftCliDeck } from './documents';

/**
 * 資料請求フォームと legacy 直リンクが指す安定 URL（Pages 上の小さい配布物）。
 * 変更・リダイレクトはレビュー後のみ。推測 URL は書かない。
 */
export const DOCUMENT_REQUEST_STABLE_PDF_HREF = griftCliDeck.href;

/**
 * 承認済み「最新」原本の外部配布（未設定 = 無効）。
 * vanityPath は fileId が人間確認されたあとだけ設定する。href は組み立てない。
 */
export const documentRequestApprovedLatestPdf = {
  /** Google Drive file ID（検証済みのときだけ値を入れる） */
  driveFileId: '',
  /** 例: '/downloads/grift-cli-overview-latest' — driveFileId 非空かつリダイレクト実装後 */
  vanityPath: '',
} as const;
