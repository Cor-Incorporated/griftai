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
    'Which parts of a candidate’s work are hard to explain? Tell us the roles and volume so we can suggest a pilot and quote a price. We also answer questions about the CLI.',
  receptionNote:
    'The AI reception opens on the Cor. Inc. website. Please leave out candidate names, source code and confidential material. We review inquiries within one business day and prioritize those that fit our support criteria.',
  receptionCta: 'Open the AI reception at Cor. Inc.',
  tellHeading: 'Share what you know so far',
  topics: [
    { label: 'Your work', detail: 'Your industry and your role in the hiring process' },
    {
      label: 'Roles and volume',
      detail: 'The positions you hire for and roughly how many candidates you refer each month',
    },
    {
      label: 'Current process',
      detail: 'How you write referrals today and which parts are hard to explain',
    },
    { label: 'Questions', detail: 'What you want to learn about the pilot, pricing or the CLI' },
  ],
  companyLink: 'See the company profile',
};
