import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DevelopmentContact from '../../src/components/common/DevelopmentContact.astro';
import DocumentDownload from '../../src/components/common/DocumentDownload.astro';
import KeyPoints from '../../src/components/common/KeyPoints.astro';
import { columnArticles, griftCliDeck, navigation } from '../../src/config';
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
    const service = `${corOrigin}/services/ai-development/`;
    expect(html).toContain(service);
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

  it('製品の問い合わせは事前案内を経てGriftの相談先を開く', () => {
    expect(navigation.footer.product).toContainEqual({ label: 'お問い合わせ', href: '/contact/' });
    expect(navigation.header.cta[0].href).toContain('intent=grift-team-beta');
    expect(readPage('contact')).toContain("corCta.griftTrial('grift-contact')");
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
    expect(html).toContain('id="deck-version"');
    expect(html).toContain(griftCliDeck.preparedOn);
    expect(html).toContain('aria-describedby="deck-version"');
    expect(html).toContain('download="grift-cli-overview.pdf"');
    expect(html).toContain('data-legacy-document-pdf');
    expect(html).toContain('data-document-request');
  });
});
