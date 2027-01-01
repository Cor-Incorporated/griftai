/** ヘッダーとフッターの英語（config/navigation.ts の英語版）。英語の無い受託開発の記事・お知らせは載せない。 */
import type { Navigation } from '@/lib/types';
import { corCta, getCorUrl } from '@/lib/cor-cta';
import { griftArticlesEn, griftCliEn } from './site';

export const navigationEn: Navigation = {
  header: {
    main: [
      { label: 'About', href: '/en/#about' },
      { label: 'TEP', href: '/en/tep/' },
      { label: 'Promises', href: '/en/#value' },
      { label: 'How it works', href: '/en/#flow' },
      { label: 'Pricing', href: '/en/pricing/' },
      { label: 'FAQ', href: '/en/faq/' },
      { label: 'Guides', href: '/en/column/' },
      { label: 'GitHub', href: griftCliEn.github },
    ],
    cta: [
      {
        label: 'Ask about a test deployment',
        href: corCta.griftTrial('grift-nav-header', 'en'),
        variant: 'primary',
      },
    ],
  },
  footer: {
    product: [
      { label: 'Home', href: '/en/' },
      { label: 'What is TEP?', href: '/en/tep/' },
      { label: 'Pricing and availability', href: '/en/pricing/' },
      { label: 'FAQ', href: '/en/faq/' },
      { label: 'Hiring guides', href: '/en/column/' },
      { label: 'GitHub (grift-cli)', href: griftCliEn.github },
      { label: 'PyPI (grift-cli)', href: griftCliEn.pypi },
      { label: 'Contact', href: '/en/contact/' },
    ],
    solutions: [
      { label: 'For staffing and SES sales teams', href: '/en/#for-sales' },
      { label: 'For recruiters and in-house development leads', href: '/en/#for-hiring' },
      { label: 'For engineers', href: '/en/#for-engineers' },
      { label: 'From the record to the referral', href: '/en/#flow' },
      { label: 'Published validation', href: '/en/#proof' },
    ],
    resources: [
      { label: 'Usage norms', href: griftCliEn.norms },
      { label: 'How to read the metrics', href: griftCliEn.metricsGuide },
      ...griftArticlesEn.map((article) => ({
        label: `The thinking behind Grift (${article.platform}, in Japanese)`,
        href: article.url,
      })),
      { label: 'Terms of Use', href: '/en/terms/' },
      { label: 'Privacy Policy', href: '/en/privacy/' },
    ],
    company: [
      { label: 'Cor.Inc.', href: getCorUrl('/', 'en') },
      { label: 'Company profile', href: getCorUrl('/company/', 'en') },
      {
        label: 'Development and adoption support',
        href: getCorUrl('/services/ai-development/', 'en'),
      },
      { label: 'GitHub', href: 'https://github.com/Cor-Incorporated' },
    ],
    legal: [],
  },
};
