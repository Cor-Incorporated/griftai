import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { griftCliDeckEn } from '../../src/config/documents';
import { isDocumentRequestEntryPath } from '../../src/config/document-request';
import { validationFacts } from '../../src/config/tep';
import {
  getAlternates,
  getLocalizedUrl,
  getSwitchUrl,
  LOCALIZED_PATHS,
  localeOfPath,
} from '../../src/i18n';
import { siteContent } from '../../src/i18n/content';
import {
  commonCopy,
  contactCopy,
  faqCopy,
  homeCopy,
  pricingCopy,
  storyCopy,
  tepCopy,
} from '../../src/i18n/copy';
import { corCta, getCorUrl } from '../../src/lib/cor-cta';

// ADR-0009: 日本語はルート、英語は /en/。片方の言語だけを直したら落ちるようにする。
const JAPANESE = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
const copies = {
  common: commonCopy,
  home: homeCopy,
  tep: tepCopy,
  pricing: pricingCopy,
  story: storyCopy,
  faq: faqCopy,
  contact: contactCopy,
};

/** 辞書の中の文字列を、キーの道と一緒に全部取り出す。 */
function strings(value: unknown, path = ''): Array<[string, string]> {
  if (typeof value === 'string') return [[path, value]];
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, child]) => strings(child, `${path}.${key}`));
  }
  return [];
}

describe('言語ごとの URL', () => {
  it('path から言語を決める（/en で始まるだけの別の path は日本語）', () => {
    expect(localeOfPath('/')).toBe('ja');
    expect(localeOfPath('/en')).toBe('en');
    expect(localeOfPath('/en/tep/')).toBe('en');
    expect(localeOfPath('/engineers/')).toBe('ja');
  });

  it('日本語の path は変えず、英語のあるページだけ /en/ を付ける', () => {
    expect(getLocalizedUrl('/pricing', 'ja')).toBe('/pricing');
    expect(getLocalizedUrl('/pricing', 'en')).toBe('/en/pricing/');
    expect(getLocalizedUrl('/tep/#what-test', 'en')).toBe('/en/tep/#what-test');
    expect(getLocalizedUrl('/#product-demo', 'en')).toBe('/en/#product-demo');
    expect(getLocalizedUrl('/column/', 'en')).toBe('/en/column/');
    expect(getLocalizedUrl('/ai-estimate-automation/', 'en')).toBe('/ai-estimate-automation/');
    expect(getLocalizedUrl('https://example.com/faq/', 'en')).toBe('https://example.com/faq/');
  });

  it('hreflang の組は両方の言語で同じになり、英語の無いページには出さない', () => {
    for (const path of LOCALIZED_PATHS) {
      const pair = getAlternates(path);
      expect(pair, path).not.toBeNull();
      expect(getAlternates(pair!.en), path).toEqual(pair);
    }
    expect(getAlternates('/ai-estimate-automation/')).toBeNull();
    expect(getAlternates('/en/404/')).toBeNull();
  });

  it('言語の切り替えは同じページへ、無ければその言語のトップへ移す', () => {
    expect(getSwitchUrl('/faq/', 'en')).toBe('/en/faq/');
    expect(getSwitchUrl('/en/faq/', 'ja')).toBe('/faq/');
    expect(getSwitchUrl('/column/', 'en')).toBe('/en/column/');
    expect(getSwitchUrl('/ai-estimate-automation/', 'en')).toBe('/en/');
  });

  it('推薦・採用の5本は日英の原稿・言語切替・トップのリンクがそろう', () => {
    const paths = (dir: string) =>
      readdirSync(new URL(`../../src/content/${dir}/`, import.meta.url))
        .filter((file) => file.endsWith('.md'))
        .map((file) => `/column/${file.slice(0, -3)}/`)
        .sort();
    const ja = paths('stories');
    expect(ja).toHaveLength(5);
    expect(paths('stories-en')).toEqual(ja);
    expect(LOCALIZED_PATHS.filter((path) => path.startsWith('/column/story-')).sort()).toEqual(ja);
    for (const locale of ['ja', 'en'] as const) {
      const { audiences, otherStories } = homeCopy(locale);
      const links = [
        ...audiences.map(({ story }) => story),
        ...otherStories.map(({ href }) => href),
      ];
      expect(links.sort()).toEqual(ja.map((path) => getLocalizedUrl(path, locale)));
    }
  });

  it('英語のページの相談先とコーポレートサイトは英語で開き、日本語の URL は変えない', () => {
    const ja = new URL(corCta.griftTrial('grift-faq'));
    const en = new URL(corCta.griftTrial('grift-faq', 'en'));
    expect(ja.searchParams.has('locale')).toBe(false);
    expect(en.searchParams.get('locale')).toBe('en');
    en.searchParams.delete('locale');
    expect(en.href).toBe(ja.href);
    expect(new URL(getCorUrl('/company/', 'en')).pathname).toBe('/en/company/');
    expect(new URL(getCorUrl('/company/')).pathname).toBe('/company/');
  });
});

describe('英語の文', () => {
  it.each(Object.entries(copies))('%s の英語に日本語の文字が残っていない', (_name, copy) => {
    expect(strings(copy('en')).filter(([, text]) => JAPANESE.test(text))).toEqual([]);
  });

  it('サイトの事実の英語にも、日本語の題と別名のほかは残っていない', () => {
    // 記事の題と代表の別名（構造化データ）は固有の名前なので、日本語のまま持つ
    const left = strings(siteContent('en')).filter(
      ([path, text]) =>
        JAPANESE.test(text) &&
        !/^\.(?:griftArticles\.\d+\.title|founder\.alternateNames)/.test(path)
    );
    expect(left).toEqual([]);
  });

  it('同じ数の項目を持つ', () => {
    const [jaHome, enHome] = [homeCopy('ja'), homeCopy('en')];
    for (const key of [
      'audiences',
      'otherStories',
      'flowSteps',
      'faqPreview',
      'pricingCards',
      'outputExample',
      'factSheets',
    ] as const) {
      expect(enHome[key].length, key).toBe(jaHome[key].length);
    }
    const [jaTep, enTep] = [tepCopy('ja'), tepCopy('en')];
    for (const key of [
      'tocItems',
      'rules',
      'compareRows',
      'exampleRows',
      'salesSteps',
      'engineerSteps',
      'nextReads',
    ] as const) {
      expect(enTep[key].length, key).toBe(jaTep[key].length);
    }
    expect(faqCopy('en').faqSections.map((s) => [s.id, s.faqs.length])).toEqual(
      faqCopy('ja').faqSections.map((s) => [s.id, s.faqs.length])
    );
    expect(pricingCopy('en').pricingFaqs.length).toBe(pricingCopy('ja').pricingFaqs.length);
  });

  it('出力の例と検証の数は、日本語と同じ値', () => {
    const counts = (locale: 'ja' | 'en') =>
      homeCopy(locale).areas.map(({ count, total }) => [count, total]);
    expect(counts('en')).toEqual(counts('ja'));
    const { card } = siteContent('en').tep.validationText;
    for (const value of [validationFacts.repoCount, 22, 15, 44, 36, '23.8%', '7.2%']) {
      expect(card).toContain(String(value));
    }
  });

  it('資料の言い方のうち、サイトでは使わないと決めたものを書いていない', () => {
    const all = Object.values(copies).flatMap((copy) => strings(copy('en')));
    const text = [...all, ...strings(siteContent('en'))].map(([, value]) => value).join('\n');
    expect(text).not.toMatch(/never sent out|signed metric|zero leak/i);
  });

  it('規約とポリシーの英訳は、正本が日本語だと示し、項の数が日本語と同じ', () => {
    for (const page of ['privacy', 'terms']) {
      const read = (file: string) =>
        readFileSync(new URL(`../../src/pages/${file}`, import.meta.url), 'utf8');
      const en = read(`en/${page}.astro`);
      expect(en).toMatch(/the\s+authoritative\s+text/);
      const numbers = (source: string, pattern: RegExp) =>
        [...source.matchAll(pattern)].map((match) => match[1]);
      expect(numbers(en, /<h2>(\d+)\./g), page).toEqual(
        numbers(read(`${page}.astro`), /as="h2" text="(\d+)\./g)
      );
    }
  });
});

describe('英語の資料', () => {
  it('英語のページからの請求を受け付ける', () => {
    for (const path of [
      '/en/',
      '/en/tep/',
      '/en/pricing/',
      '/en/faq/',
      '/en/contact/',
      '/en/materials/',
    ]) {
      expect(isDocumentRequestEntryPath(path), path).toBe(true);
    }
    expect(isDocumentRequestEntryPath('/en/privacy/')).toBe(false);
  });

  it('英語の PDF の説明は実測値と同じで、前の URL は英語の資料のページへ転送する', () => {
    // Grift Product Guide（英語）: 14 ページ・5,362,832 byte・SHA-256 c51242af…
    expect(griftCliDeckEn.preparedOn).toBe('2026-12-29');
    expect(griftCliDeckEn.note).toContain('Grift CLI v1.1.2 as of December 29, 2026');
    expect(griftCliDeckEn.pages).toBe(14);
    expect(griftCliDeckEn.sizeLabel).toBe(`about ${Math.round(5362832 / 1024 / 1024)} MB`);
    const redirects = readFileSync(new URL('../../public/_redirects', import.meta.url), 'utf8');
    expect(redirects).toContain(`${griftCliDeckEn.legacyHref} /en/materials/?from=legacy-pdf 302`);
    expect(siteContent('en').deck).toBe(griftCliDeckEn);
  });
});
