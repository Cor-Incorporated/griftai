/**
 * 数えるクリック（問い合わせへの CTA と、資料のダウンロード）を GA4 と Clarity のイベントにする。
 * BaseLayout.astro の document へのクリックのリスナーから呼ぶ。
 *
 * 資料は 3 つに分けて数える。
 * - generate_lead: 請求の完了。受付ごとに 1 回（DocumentRequestForm.astro が送る）
 * - document_download: 請求のあとに始まる PDF の取得
 * - deck_download: フォームを通さない直接のダウンロード
 */

export type CtaMethod = 'chat' | 'tel' | 'mail';

export type TrackedClick =
  | {
      name: 'cta_click';
      params: { cta_method: CtaMethod; cta_source: string; cta_intent: string; link_url: string };
    }
  | {
      name: 'deck_download';
      params: { file_name: string; placement: string; link_url: string };
    }
  | {
      name: 'document_download';
      params: { document_slug: string };
    };

export interface ClickContext {
  /** クリックされたリンクの href（絶対 URL） */
  href: string;
  /** リンクの置き場所（近くの section の id など）。問い合わせの CTA は URL の source を優先する */
  placement: string;
  /** このサイトのオリジン（location.origin） */
  siteOrigin: string;
  /** Cor.株式会社のサイトのオリジン（getCorBaseUrl()） */
  corOrigin: string;
  /** 資料請求の受付のあとに始めた取得なら、資料の種別。直接のダウンロードには無い */
  requestedDocument?: string;
}

const DOWNLOAD_PATH = /^\/downloads\/[^/]+\.pdf$/i;

const parseUrl = (value: string): URL | null => {
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

const contactClick = (
  method: CtaMethod,
  source: string,
  intent: string,
  linkUrl: string
): TrackedClick => ({
  name: 'cta_click',
  params: { cta_method: method, cta_source: source, cta_intent: intent, link_url: linkUrl },
});

export function describeTrackedClick(context: ClickContext): TrackedClick | null {
  const url = parseUrl(context.href);
  if (!url) return null;

  // 電話番号とメールアドレスは GA4 に送らない（個人を特定できる情報を送らない決まり）。種類だけを残す
  if (url.protocol === 'tel:') return contactClick('tel', context.placement, '', 'tel:');
  if (url.protocol === 'mailto:') return contactClick('mail', context.placement, '', 'mailto:');

  const corOrigin = parseUrl(context.corOrigin)?.origin;
  if (url.origin === corOrigin && url.pathname.startsWith('/contact')) {
    return contactClick(
      'chat',
      url.searchParams.get('source') ?? context.placement,
      url.searchParams.get('intent') ?? '',
      url.href
    );
  }

  if (url.origin === parseUrl(context.siteOrigin)?.origin && DOWNLOAD_PATH.test(url.pathname)) {
    if (context.requestedDocument) {
      return {
        name: 'document_download',
        params: { document_slug: context.requestedDocument },
      };
    }
    return {
      name: 'deck_download',
      params: {
        file_name: url.pathname.split('/').pop() ?? '',
        placement: context.placement,
        link_url: url.href,
      },
    };
  }

  return null;
}
