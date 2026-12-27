import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it, vi } from 'vitest';
import { griftCli, siteConfig } from '../../src/config';
import Faq from '../../src/pages/faq.astro';
import Pricing from '../../src/pages/pricing.astro';

vi.mock('astro:content', () => ({ getCollection: async () => [] }));

const unconditional = /誰が(?:何度)?実行しても|手元のPCだけで動/;

describe('Grift CLI の計測・検算とデータの扱い', () => {
  it('CMS の既存記事とお知らせも共通の説明と一致する', () => {
    const read = (path: string) =>
      readFileSync(new URL(`../../src/content/${path}.md`, import.meta.url), 'utf8');
    const article = read('articles/git-history-facts');
    const news = read('news/cli-published');
    expect(article).toContain(griftCli.measurement);
    expect(news).toContain(griftCli.dataHandling);
    expect(article).not.toMatch(unconditional);
    expect(news).not.toMatch(unconditional);
  });

  it.each([
    { path: '/faq/', page: Faq },
    { path: '/pricing/', page: Pricing },
  ])('$path の本文と検索向けの回答で条件を省かない', async ({ path, page }) => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(page, {
      request: new Request(new URL(path, siteConfig.url)),
    });
    const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1].replace(/<[^>]+>/g, '');
    const faq = [
      ...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs),
    ]
      .map((match) => JSON.parse(match[1]))
      .find((block) => block['@type'] === 'FAQPage');
    const answers: string[] = faq.mainEntity.map(
      (item: { acceptedAnswer: { text: string } }) => item.acceptedAnswer.text
    );
    for (const statement of [griftCli.measurement, griftCli.verification, griftCli.dataHandling]) {
      expect(main).toContain(statement);
      if (path === '/faq/') expect(answers.some((answer) => answer.includes(statement))).toBe(true);
    }
    for (const text of [main, ...answers]) {
      expect(text).not.toMatch(unconditional);
    }
    expect(main).toContain(griftCli.releaseNote);
    expect(main).toContain('企業向けの正式版');
    expect(answers.join('')).toContain('企業向けの正式版');
  });
});
