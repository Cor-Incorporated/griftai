import { corCta } from '@/lib/cor-cta';
import type { pricing as pricingJa } from '../ja/pricing';
import { griftCliEn as griftCli } from './site';

/** /en/pricing/ の文。日本語は ja/pricing.ts。 */
const contactUrl = corCta.griftTrial('grift-pricing', 'en');

const offerings = [
  {
    name: 'Grift CLI',
    status: `Available · v${griftCli.version}`,
    target: 'For engineers, and anyone else',
    price: 'Free',
    priceNote: 'Open source under the MIT License',
    description: `A command-line tool that extracts verifiable facts from git history. ${griftCli.dataHandling}`,
    features: [
      `Install it with ${griftCli.installCommand} and try it with ${griftCli.firstRunCommand}`,
      griftCli.releaseNote,
      griftCli.measurement,
      griftCli.verification,
      'Metric definitions, validation results and usage norms are public',
    ],
    cta: 'See the Grift CLI on GitHub',
    href: griftCli.github,
    primary: false,
  },
  {
    name: 'Test deployment (PoC)',
    target: 'For staffing firms, SES firms and companies that build their own software',
    price: 'Quoted individually',
    priceNote: 'Based on scope and volume',
    description:
      'Try it in your actual work, using records the candidates share themselves: explain why you are referring someone with evidence, or check what kind of work a candidate has done.',
    features: [
      'We decide the scope of the test together (roles, volume and period)',
      'The viewer for sales and hiring teams is in development',
      'The design includes how candidates give consent and share their records',
      'The cost is quoted individually once the scope is set',
    ],
    cta: 'Ask about a test deployment',
    status: 'Open for inquiries',
    href: contactUrl,
    primary: true,
  },
];

const pricingFaqs = [
  {
    question: 'How much does it cost?',
    answer:
      'The Grift CLI is free (MIT License). Test deployments (PoC) for staffing firms, SES firms and companies that build their own software are quoted individually, based on scope and volume. We will announce the price of the full version for companies on this page once it is set.',
  },
  {
    question: 'When will the full version for companies be available?',
    answer:
      'We aim to release it in 2027, based on the results of test deployments. We will announce the timing and price once they are set.',
  },
  {
    question: 'What happened to Team Beta, Paid Trial and Estimate Audit?',
    answer:
      'We withdrew them in October 2026. Grift changed direction: instead of a web app that supports estimates, we now work on the CLI that extracts verifiable facts from git history, and on support for referrals by staffing firms. The AI reception also takes questions about the earlier plans.',
  },
  {
    question: 'Do engineers pay anything?',
    answer:
      'No. The Grift CLI is free to use. We plan to earn revenue from the staffing firms, SES firms and companies building their own software that use test deployments and the full version.',
  },
];

const trialSteps = [
  {
    title: 'Get in touch',
    body: 'Tell us how your referrals work today and what is causing you trouble.',
  },
  {
    title: 'Decide the scope of the test',
    body: 'Together we decide the roles, volume and period, and how candidates give consent. We then quote the cost.',
  },
  {
    title: 'Try it in your referrals',
    body: 'Using the results candidates produced on their own computers, try explaining the reason for a referral with evidence.',
  },
];

export const pricing: typeof pricingJa = {
  offerings,
  pricingFaqs,
  trialSteps,
  title: 'Pricing and availability',
  titleTag: 'Pricing | Free CLI, individually quoted trials | Grift',
  ogTitle: 'Pricing and availability | Grift',
  description:
    'The Grift CLI is free. Test deployments (PoC) for staffing firms and hiring teams are quoted individually. The company screen is planned for 2027.',
  breadcrumb: 'Pricing and availability',
  h1: 'Grift pricing and availability',
  subtitle:
    'The Grift CLI is free. Test deployments (PoC) for staffing firms, SES firms and companies that build their own software are quoted individually, based on scope and volume.',
  summaryHeading: 'Pricing at a glance',
  upcoming: {
    status: 'In development',
    name: 'Report viewer for sales and hiring teams',
    price: 'Price undecided',
    target: 'Target release in 2027',
  },
  summaryNote:
    'While we prepare the viewer, you can already talk to us about trying records shared by candidates in your referrals or interviews.',
  withdrawn:
    'The plans we used to offer (Team Beta, Paid Trial and Estimate Audit) were withdrawn in October 2026.',
  faqHeading: 'Frequently asked questions',
  stepsKicker: 'How a test deployment works',
  stepsHeading: 'Three steps from inquiry to test',
  ctaHeading: 'Test whether it works in your own referrals',
  ctaLead:
    'Tell us how you refer candidates today, and we will suggest a scope for the test and quote it individually. You do not need to share candidate names, source code, confidential documents or credentials for the first discussion.',
  trialCta: 'Ask about a test deployment',
  githubCta: 'See the Grift CLI on GitHub',
  faqCta: 'See the FAQ',
};
