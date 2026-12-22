import type { contactPage as contactPageJa } from '../ja/contact';

/** /en/contact/ の文。日本語は ja/contact.ts。 */
export const contactPage: typeof contactPageJa = {
  title: 'Contact',
  titleTag: 'Ask about a test deployment (PoC) | Grift',
  phoneCta: (phone) => `Call us (${phone})`,
  description:
    'Tell us the roles and the number of candidates. We will suggest a scope for a test deployment (PoC) and quote it individually.',
  breadcrumb: 'Contact',
  h1: 'Ask about a Grift test deployment or the CLI',
  subtitle:
    'For staffing firms, SES (contract engineering) firms and companies that build their own software, we suggest a scope for a test deployment (PoC) and quote it individually. You can also ask how to use the Grift CLI.',
  receptionNote:
    "The AI reception opens on the website of Cor.Inc., the company behind Grift. For the first conversation, you do not need candidates' names, source code or confidential materials.",
  receptionCta: "Go to Cor.Inc.'s AI reception",
  tellHeading: 'What helps us when you get in touch (as far as you know)',
  tell1: "Your company's line of business and your role",
  tell2: 'The roles you refer or hire for, and roughly how many referrals you make per month',
  tell3: 'How you put together the reasons for a referral today',
  tell4:
    'What you would like to check, such as the scope and cost of a test deployment or how to use the CLI',
  companyLink: 'See the company profile',
};
