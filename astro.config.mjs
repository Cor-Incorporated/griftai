import { readdirSync, renameSync, rmdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import tailwindcss from '@tailwindcss/vite';
import { siteConfig } from './src/config';
import { getAlternates, LOCALIZED_PATHS } from './src/i18n';
import { rehypeLineBreaks } from './src/lib/rehype-line-breaks';
import { publishedSlugs } from './scripts/lib/cms-publish.mjs';

const siteUrl = process.env.SITE_URL || siteConfig.url;

// Grift のストーリー（/column/<id>/）。src/content/stories の .md と1対1。
const storyPaths = readdirSync(new URL('./src/content/stories/', import.meta.url))
  .filter((file) => file.endsWith('.md'))
  .map((file) => `/column/${file.replace(/\.md$/, '')}/`);

const contentPaths = (dir, prefix) =>
  publishedSlugs(fileURLToPath(new URL(dir, import.meta.url))).map((slug) => `${prefix}${slug}/`);

/**
 * 英語の 404 を /en/404.html に置く。Astro が 404.html にするのはルートの 404 だけで、
 * Cloudflare Pages は URL に一番近い 404.html を返すため、/en/ の下で無い URL を開いた人に英語で出す。
 */
const englishNotFound = {
  name: 'english-not-found',
  hooks: {
    'astro:build:done': ({ dir }) => {
      renameSync(new URL('en/404/index.html', dir), new URL('en/404.html', dir));
      rmdirSync(new URL('en/404/', dir));
    },
  },
};

export default defineConfig({
  site: siteUrl,
  // Keep the spaces between inline elements in existing templates.
  compressHTML: true,
  // hover で内部リンクをプリフェッチし、ClientRouter と合わせて
  // ページ遷移をほぼ瞬時にする（滞在時間・体感速度の向上）
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  integrations: [
    mdx(),
    icon(),
    englishNotFound,
    sitemap({
      i18n: { defaultLocale: 'ja', locales: { ja: 'ja-JP', en: 'en' } },
      filter: (page) => {
        const allowedPaths = new Set([
          // 日本語と英語の両方があるページ
          ...LOCALIZED_PATHS.flatMap((path) => Object.values(getAlternates(path) ?? {})),
          // 納品された SEO コンテンツ（コラム）
          '/column/',
          '/ai-estimate-automation/',
          '/ai-tool-requirement-definition/',
          '/automation-ai-develop-estimate/',
          '/automation-tool-requirement/',
          '/basis-estimate-automation/',
          '/cost-ai-develop-estimate/',
          '/create-estimate-automation/',
          '/market-price-ai-develop/',
          '/requirement-definition-ai/',
          '/tool-upstream-process-ai/',
          '/articles/',
          '/news/',
          ...storyPaths,
          ...contentPaths('./src/content/articles/', '/articles/'),
          ...contentPaths('./src/content/news/', '/news/'),
        ]);

        const pathname = new URL(page).pathname;
        return allowedPaths.has(pathname);
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  // markdown の本文（articles・news・stories）に、文と塊の印を付ける（docs/design/layout-rules.md の R1）。
  markdown: {
    processor: unified({ rehypePlugins: [rehypeLineBreaks] }),
  },
});
