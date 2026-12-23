import { readdirSync, readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DevelopmentColumnNote from '../../src/components/common/DevelopmentColumnNote.astro';
import DevelopmentContact from '../../src/components/common/DevelopmentContact.astro';
import DocumentDownload from '../../src/components/common/DocumentDownload.astro';
import KeyPoints from '../../src/components/common/KeyPoints.astro';
import { columnArticles, developmentColumns, griftCliDeck, navigation } from '../../src/config';
import { DOCUMENT_REQUEST_ENTRY_PATHS } from '../../src/config/document-request';
import { describeTrackedClick } from '../../src/lib/analytics-events';

const readPage = (slug: string) =>
  readFileSync(new URL(`../../src/pages/${slug}.astro`, import.meta.url), 'utf8');

describe('開発コラムと製品相談の行き先', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('コラム一覧と各記事は開発相談を案内し、以前の製品相談には送らない', async () => {
    const container = await AstroContainer.create();
    const paths = new Set(columnArticles.map(({ href }) => href));
    expect(paths.size).toBe(10);
    for (const href of ['/column/', ...paths]) {
      const slug = href.slice(1, -1);
      const page = readPage(slug);
      const source = `grift-column-${slug === 'column' ? 'index' : slug}`;
      expect(page, href).toContain(`<DevelopmentContact source="${source}"`);
      expect(page, href).not.toMatch(/griftTrial|grift-team-beta|お気軽|AI実装会社/);
      if (slug !== 'column') {
        expect(page, href).toContain(`<KeyPoints href="${href}"`);
        const intro = await container.renderToString(KeyPoints, { props: { href } });
        expect(intro).toContain('システム開発の上流工程');
        expect(intro).toContain('href="/#product-demo"');
      }
    }
  });

  it('開発支援を先に示し、相談先とクリックの計測には開発の種類と記事の識別子を渡す', async () => {
    const corOrigin = 'https://preview-cor.example';
    vi.stubEnv('PUBLIC_COR_BASE_URL', corOrigin);
    const source = 'grift-column-ai-estimate-automation';
    const container = await AstroContainer.create();
    const html = await container.renderToString(DevelopmentContact, { props: { source } });
    const service = `${corOrigin}/services/confidential-ai-assessment/`;
    expect(html).toContain(service);
    expect(html).toContain(`${corOrigin}/contact/materials/`);
    expect(html).toContain('内製化支援の事前調査を相談する');
    const href = html
      .match(/href="([^"]*\/contact\/chat\/\?[^"]*)"/)?.[1]
      ?.replaceAll('&amp;', '&');
    expect(href).toBe(
      `${corOrigin}/contact/chat/?intent=contract-dev&source=${source}&utm_source=grift&utm_medium=cta`
    );
    expect(html.indexOf(service)).toBeLessThan(html.indexOf('/contact/chat/?'));
    expect(
      describeTrackedClick({
        href: href!,
        corOrigin,
        placement: 'main',
        siteOrigin: 'https://griftai.org',
      })
    ).toMatchObject({
      name: 'cta_click',
      params: { cta_source: source, cta_intent: 'contract-dev', cta_method: 'chat' },
    });
  });

  // ADR-0008: Grift のサイトにある受託開発の解説記事を、Grift の導線から切り離す
  it('解説記事の各ページは Grift の機能でないことを示し、Grift の資料を配らない', async () => {
    const container = await AstroContainer.create();
    const note = await container.renderToString(DevelopmentColumnNote);
    expect(note.replace(/<[^>]+>/g, '').trim()).toBe(developmentColumns.note);
    for (const { href } of columnArticles) {
      const page = readPage(href.slice(1, -1));
      expect(page, href).toMatch(/<ArticleAuthor \/>\s*<DevelopmentColumnNote \/>/);
      expect(page, href).not.toContain('DocumentDownload');
      expect(DOCUMENT_REQUEST_ENTRY_PATHS, href).not.toContain(href);
    }
  });

  it('トップ・料金・TEP などの Grift のページと共通部品から、解説記事へリンクしない', () => {
    const allowed = new Set([
      'pages/column.astro',
      'pages/llms.txt.ts',
      'config/columns.ts',
      ...columnArticles.map(({ href }) => `pages/${href.slice(1, -1)}.astro`),
    ]);
    const src = new URL('../../src/', import.meta.url);
    const files = (readdirSync(src, { recursive: true }) as string[])
      .map((file) => file.replaceAll('\\', '/'))
      .filter((file) => /\.(astro|ts|tsx|md|mdx)$/.test(file) && !allowed.has(file));
    expect(files.length).toBeGreaterThan(50);
    for (const file of files) {
      const source = readFileSync(new URL(file, src), 'utf8');
      for (const { href } of columnArticles) {
        expect(
          source.includes(`"${href}"`) || source.includes(`'${href}'`),
          `${file} ${href}`
        ).toBe(false);
      }
    }
  });

  it('コラム一覧は物語のあとに別の枠で解説記事を並べ、サイトマップにも残す', () => {
    const list = readPage('column');
    expect(developmentColumns.heading).toBe('受託開発の見積・要件定義（運営会社Cor.の解説記事）');
    expect(list.indexOf('story-heading')).toBeLessThan(list.indexOf('developmentColumns.heading'));
    expect(list).toContain('columnArticles.map');
    const sitemap = readFileSync(new URL('../../astro.config.mjs', import.meta.url), 'utf8');
    for (const { href } of columnArticles) expect(sitemap).toContain(`'${href}'`);
  });

  it('製品の問い合わせは事前案内を経てGriftの相談先を開く', () => {
    expect(navigation.footer.product).toContainEqual({ label: 'お問い合わせ', href: '/contact/' });
    expect(navigation.header.cta[0].href).toContain('intent=grift-team-beta');
    const contact = readFileSync(
      new URL('../../src/components/pages/ContactPage.astro', import.meta.url),
      'utf8'
    );
    expect(contact).toContain("corCta.griftTrial('grift-contact', locale)");
  });

  it('出力見本を先に案内し、PDFの対象日と版をダウンロードリンクに結び付ける', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(DocumentDownload);
    expect(html).toContain('href="/#product-demo"');
    expect(html).toContain(`href="${griftCliDeck.href}"`);
    const demoIdx = html.indexOf('href="/#product-demo"');
    const legacyIdx = html.indexOf('data-legacy-document-pdf');
    expect(demoIdx).toBeGreaterThan(-1);
    expect(legacyIdx).toBeGreaterThan(demoIdx);
    expect(html).toMatch(/id="deck-version"[^>]*>[^<]*2026年12月23日[^<]*最新版/);
    expect(html).toContain('aria-describedby="deck-version"');
    expect(html).toContain('download="grift-cli-overview.pdf"');
    expect(html).toContain('data-legacy-document-pdf');
    expect(html).toContain('data-document-request');
  });
});
