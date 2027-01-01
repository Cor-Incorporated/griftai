import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { articleFrontmatterSchema, newsFrontmatterSchema } from './config/cms-schema';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishedDate: z.coerce.date(),
    author: z.string(),
    image: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    order: z.number().default(0),
    section: z.string(),
    draft: z.boolean().default(false),
  }),
});

const changelog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/changelog' }),
  schema: z.object({
    version: z.string(),
    date: z.coerce.date(),
    title: z.string(),
    type: z.enum(['major', 'minor', 'patch']),
    draft: z.boolean().default(false),
  }),
});

const testimonials = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/testimonials' }),
  schema: z.object({
    quote: z.string(),
    author: z.string(),
    role: z.string(),
    company: z.string(),
    avatar: z.string().optional(),
    featured: z.boolean().default(false),
    order: z.number().default(0),
    draft: z.boolean().default(false),
  }),
});

// Grift のストーリー（よくある場面をもとにした架空の物語）。/column/<id>/ に出し、
// トップの「課題」カードから1本ずつリンクする。架空であることはページ側で必ず表示する。
const storySchema = z.object({
  title: z.string(),
  description: z.string(),
  /** トップの「課題」カードのラベル（例: 紹介会社・SESの営業） */
  who: z.string(),
  /** トップの「課題」カードの見出し */
  problem: z.string(),
  lead: z.string(),
  order: z.number(),
  publishedDate: z.coerce.date(),
});

const stories = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/stories' }),
  schema: storySchema,
});

const storiesEn = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/stories-en' }),
  schema: storySchema,
});

// 記事とお知らせ。CMS（Sveltia）が編集する。下書き（isDraft）は各ページで除く。
const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: articleFrontmatterSchema,
});

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: newsFrontmatterSchema,
});

export const collections = {
  blog,
  docs,
  changelog,
  testimonials,
  stories,
  storiesEn,
  articles,
  news,
};
