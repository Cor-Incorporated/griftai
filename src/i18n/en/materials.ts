import type { materialsPage as ja } from '../ja/materials';

/** Copy for /en/materials/. The keys follow ja/materials.ts. */
export const materialsPage: typeof ja = {
  title: (format, pages) => `Download the product guide (${format}, ${pages} pages) - Grift`,
  description: (pages) =>
    `A ${pages}-page guide for companies considering Grift: what git records can show, where it is used, and how a test deployment works.`,
  breadcrumb: 'Product guide',
  h1: 'Get the product guide',
  lead: 'See how a recruiter uses a developer’s shared record to write a referral and prepare interview questions. The guide uses a fictional project. Download the PDF as soon as you submit the form.',
  preview: 'Preview the sample report before requesting the guide',
  contentsHeading: 'What is in the guide',
  edition: (format, pages, size) => `${format}, ${pages} pages, ${size}`,
};
