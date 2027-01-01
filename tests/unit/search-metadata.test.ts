import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it, vi } from 'vitest';
import SEO from '../../src/components/common/SEO.astro';
import StructuredData from '../../src/components/common/StructuredData.astro';
import { columnArticles, company, griftCli, siteConfig } from '../../src/config';
import { GET } from '../../src/pages/llms.txt';

vi.mock('astro:content', () => ({ getCollection: async () => [] }));

function schema(html: string, type: string) {
  const blocks = [
    ...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs),
  ];
  return blocks.map((match) => JSON.parse(match[1])).find((block) => block['@type'] === type);
}

async function seo(path: string) {
  const container = await AstroContainer.create();
  return container.renderToString(SEO, {
    request: new Request(new URL(path, siteConfig.url)),
    props: { title: 'Grift', description: siteConfig.description },
  });
}

describe('Grift と受託開発の解説を検索向けにも分ける', () => {
  it.each(columnArticles)(
    '$href の主題は $category、パンくずは記事側だけに出す',
    async ({ href, category }) => {
      const html = await seo(href);
      const page = schema(html, 'WebPage');
      expect(page.about).toEqual({ '@type': 'Thing', name: category });
      expect(page).not.toHaveProperty('breadcrumb');
      expect(schema(html, 'BreadcrumbList')).toBeUndefined();
      expect(html).toContain(`name="keywords" content="${category}"`);
    }
  );

  it('物語と解説が並ぶコラム一覧では主題を製品に限定せず、パンくずを出す', async () => {
    const html = await seo('/column/');
    const page = schema(html, 'WebPage');
    expect(page).not.toHaveProperty('about');
    expect(schema(html, 'BreadcrumbList')['@id']).toBe(page.breadcrumb['@id']);
  });

  it('英語のコラム一覧にだけ自動パンくずを出し、各話は3階層のパンくずに任せる', async () => {
    const index = await seo('/en/column/');
    expect(
      schema(index, 'BreadcrumbList').itemListElement.map(({ name }: { name: string }) => name)
    ).toEqual(['Home', 'Hiring guides']);
    const article = await seo('/en/column/story-java-5-years/');
    expect(schema(article, 'BreadcrumbList')).toBeUndefined();
    expect(schema(article, 'WebPage').inLanguage).toBe('en');
    expect(schema(article, 'WebPage').about).toEqual({ '@id': `${siteConfig.url}/#software` });
  });

  it.each(['/', '/column/story-java-5-years/'])('%s の主題は引き続き製品', async (path) => {
    const html = await seo(path);
    expect(schema(html, 'WebPage').about).toEqual({ '@id': `${siteConfig.url}/#software` });
    expect(schema(html, 'Organization').description).toBe(company.lead);
  });

  it('構造化データと llms.txt に試験版の配布先と検算条件を明示する', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(StructuredData, { props: { type: 'software' } });
    const software = schema(html, 'SoftwareApplication');
    const llms = await (await GET({} as Parameters<typeof GET>[0])).text();
    expect(software.description).toBe(siteConfig.description);
    expect(software.downloadUrl).toBe(`${griftCli.pypi}${griftCli.version}/`);
    for (const text of [griftCli.measurement, griftCli.verification, griftCli.dataHandling]) {
      expect(software.featureList).toContain(text);
      expect(llms).toContain(text);
    }
    for (const text of [
      siteConfig.description,
      company.lead,
      griftCli.releaseNote,
      griftCli.sampleNote,
      griftCli.installCommand,
      griftCli.releaseUrl,
    ]) {
      expect(llms).toContain(text);
    }
    expect(llms).not.toMatch(/誰が実行しても|手元のPCだけで動|毎回同じ結果/);
    const columns = llms.split('## 受託開発の見積・要件定義（運営会社Cor.の解説記事）')[1];
    for (const { title, href } of columnArticles) {
      expect(columns).toContain(`[${title}](${siteConfig.url}${href})`);
    }
  });
});
