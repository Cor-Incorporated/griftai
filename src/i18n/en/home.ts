import { griftCliEn as griftCli } from './site';
import { corCta } from '@/lib/cor-cta';
import type { home as homeJa } from '../ja/home';

/** トップ（/en/）の文。日本語は ja/home.ts。 */
// 英語の物語はまだ無いので、立場ごとの案内は TEP のページの該当する所へつなぐ。
const audiences = [
  {
    id: 'for-sales',
    label: 'For staffing and SES sales teams',
    title: 'Explain why you are referring someone',
    body: 'Set the work a role calls for beside what the person actually handled, and sort out what to tell the client and what to ask the person.',
    linkLabel: 'See the steps from sharing to interview →',
    story: '/en/tep/#use-sales',
  },
  {
    id: 'for-hiring',
    label: 'For in-house recruiters, and people leading a move to in-house development',
    title: 'Prepare for the interview',
    body: 'Look at the record of maintenance and tests, and talk with the person about the work you want them to take on after they join.',
    linkLabel: 'See what the record shows →',
    story: '/en/tep/#what',
  },
  {
    id: 'for-engineers',
    label: 'For engineers',
    title: 'Add a record of your work to your résumé',
    body: 'Check your own work on your own computer. You decide which records to share.',
    linkLabel: 'See how to run it yourself →',
    story: '/en/tep/#use-engineers',
  },
];

const flowSteps = [
  { title: 'Measure locally', body: 'The candidate runs the Grift CLI on their own computer.' },
  { title: 'Share the record', body: 'The candidate chooses which records to share.' },
  {
    title: 'Compare with the role',
    body: "The sales team sets the role's requirements beside the person's work.",
  },
  {
    title: 'Confirm in the interview',
    body: 'Ask the person about the background and the reasons for their decisions.',
  },
  {
    title: 'Refer with evidence',
    body: 'Give the client what you confirmed as the reason for the referral.',
  },
];

const faqPreview = [
  {
    q: 'Does it give scores or rankings?',
    a: 'No. It gives you material for a conversation with the person. The usage norms prohibit deciding pass or fail on numbers alone.',
  },
  { q: 'What information leaves my computer?', a: griftCli.dataHandling },
  { q: 'What can be verified?', a: griftCli.verification },
];

const pricingCards: (typeof homeJa)['pricingCards'] = [
  {
    name: 'Grift CLI',
    price: 'Free (MIT License)',
    description: griftCli.alphaNote,
    href: griftCli.github,
    cta: 'See the Grift CLI on GitHub',
  },
  {
    name: 'Test deployment (PoC)',
    price: 'Quoted individually',
    description:
      'Open to staffing firms, SES firms and companies that build their own software. Tell us the roles and the number of candidates, and we will suggest a scope and a cost.',
    href: corCta.griftTrial('grift-lp-pricing-trial', 'en'),
    cta: 'Ask about a test deployment',
  },
  {
    name: 'Full version for companies',
    price: 'In preparation',
    description:
      'We aim to release it in 2027, based on the results of test deployments. The price has not been set.',
    href: null,
    cta: null,
  },
];

// 値は ja/home.ts と同じ出力の例。CLI の出力は日本語が中心なので、ここでは訳して示す。
const areas = [
  { label: 'Server side', detailLabel: 'Server-side logic', count: 28, total: 51 },
  { label: 'Tests', detailLabel: 'Tests', count: 23, total: 23 },
  { label: 'Docs', detailLabel: 'Docs', count: 7, total: 7 },
];
const total = areas.reduce((sum, area) => sum + area.total, 0);
const viewpoint = 'How they prioritized quality and refactoring during long-term maintenance';
const outputExample: (typeof homeJa)['outputExample'] = [
  { label: 'Project', value: 'my-app', strong: true },
  { label: 'Main language', value: 'py' },
  {
    label: "Person's changes / total",
    value: `${areas.reduce((sum, area) => sum + area.count, 0)} / ${total}`,
    nowrap: true,
  },
  {
    label: 'Areas handled (person / total)',
    value: areas.map((area) => `${area.detailLabel} ${area.count} / ${area.total}`).join(', '),
  },
  { label: 'Period', value: '2024-01 to 2025-11', nowrap: true },
  { label: 'Test co-change (same commit)', value: '0% (0 of 28)', nowrap: true },
  { label: 'Test-only changes', value: '23', nowrap: true },
  { label: 'Change size (median lines / files)', value: '18.0 lines (IQR 12.0) / 2.0 files' },
  { label: 'History structure (how changes are merged)', value: 'Linear history' },
];
const factSheets = [
  {
    title: '[Composite observation] Long-term, regular maintenance',
    rows: [
      [
        'Evidence',
        'Changes in 23 of 23 months (100%) from 2024-01 to 2025-11, 58 changes / Period covered: 2024-01-05 to 2025-11-06 / Last year (2024-11-13 to 2025-11-12): 31 of 58 (53%)',
      ],
      ['Statistical confidence', 'Low (n=58, n<100)'],
      [
        'Criteria',
        'At least 20 changes, a period of at least 12 months, active in at least 50% of months',
      ],
      ['Point to confirm', viewpoint],
    ],
  },
  {
    title:
      '[Single observation] Low share of same-commit test updates (share ≤ 5%: tests updated separately, or checked by other means)',
    rows: [
      ['Evidence', 'Tests updated in the same commit: 0 of 28 (0%) / Test-only changes: 23'],
      ['Statistical confidence', 'Low (n=28, n<100)'],
      [
        'Criteria',
        'Same-commit test updates ≤ 5% of production code changes (at least 20 production changes)',
      ],
      [
        'Point to confirm',
        'Whether tests were added in separate commits, or how else they checked the code (manual QA, type checking, monitoring and so on)',
      ],
    ],
  },
];

export const home: typeof homeJa = {
  audiences,
  otherStories: [],
  otherStoriesLabel: '',
  flowSteps,
  faqPreview,
  pricingCards,
  areas,
  total,
  viewpoint,
  outputExample,
  factSheets,
  deckCta: (format, pages) => `Download the guide (${format}, ${pages} pages)`,
  title: 'Grift | An open-source tool that extracts verifiable facts from git history',
  titleTag: 'Grift | Check referrals and hires against git history',
  ogTitle: 'Check referrals and hires against git history | Grift',
  kicker: 'For staffing and SES (contract engineering) sales teams, and in-house recruiters',
  h1: 'Check the basis for referrals and hires in git history',
  lead: 'From records the candidate shares, see which parts of the code they changed and how they tested, what a referral can state, and what to ask in interviews. ',
  leadLink: 'See how to read the output',
  cliPrice: 'Free',
  cliPriceNote: 'Run by the candidate, on their own computer',
  trialName: 'Test deployment (PoC)',
  trialPrice: 'Quoted individually',
  trialPriceNote: 'The screen for sales is in preparation',
  trialCta: 'Ask about a test deployment',
  receptionNote: 'Cor.Inc., the company behind Grift, takes inquiries through its AI reception.',
  githubCta: 'See the Grift CLI on GitHub (for engineers)',
  viewpointNote:
    'The report lists points to confirm in the interview. They appear only when there is a record that the person gave consent for the ID they claimed.',
  cliDetailSummary: 'See what grift me returns, and the commands',
  cliFigureLabel: 'Example of how to use the Grift CLI',
  cmdInstall: '# Install (pin the alpha version)',
  cmdFirst: '# Put your own record on one page (check the emails and counts, then type yes)',
  cmdMulti: '# Look back over several repositories together',
  cmdSave: '# Save it to hand over',
  cmdAnon: '# Save it with repository and author names masked',
  cmdVerify:
    '# The recipient recomputes it on the same repository (VERIFIED means the numbers match)',
  outputLabel: 'What grift me returns',
  outputHeading: 'The result of running grift me on a sample repository',
  outputIntro:
    ' Tendencies are not stated as conclusions. Each comes with its evidence, statistical confidence, criteria and points to confirm.',
  outputTableLabel: 'Table of what grift me returns',
  outputReading:
    'Test co-change counts, out of the 28 commits that changed production code, those that also changed tests in the same commit. 0% does not mean the person writes no tests. Here, tests were changed in 23 separate, test-only commits. Change size is how large a single change is, and the IQR (interquartile range) shows how spread out the middle half is.',
  outputCaptionBefore: 'For details of the commands, see ',
  outputCaptionAfter: '.',
  scenariosHeading: 'Where Grift is used',
  scenariosWho1: 'Grift is for sales teams and recruiters, ',
  scenariosWho2: 'people leading a move to in-house development,',
  scenariosWho3: ' and engineers themselves.',
  scenariosNavLabel: 'Uses by role',
  statusHeading: 'What you can use now, and what is in preparation',
  statusNow: 'Available now',
  statusNowBody:
    'A tool engineers use to extract numbers from the history on their own computer. No generative AI is used in measurement.',
  statusNowLink: 'See how each metric is counted, and its limits →',
  statusNowGithub: '→ See the Grift CLI on GitHub',
  statusNext: 'In preparation',
  statusNextName: 'Screen for sales and HR',
  statusNextBody:
    'We are preparing a screen that helps sales and HR read the record and compare it with the experience a role calls for.',
  statusNextLink: 'See who the test deployment is for and what it costs →',
  statusNextContact: "Ask through Cor.'s AI reception →",
  whoTerm: 'Who uses it',
  whoBody:
    'Staffing and SES sales teams, recruiters at companies that build their own software, people leading a move to in-house development, and engineers themselves.',
  whoPhrase: 'in-house development',
  valueNote:
    "One of Cor.'s values is “Put facts in between.” Grift shows records that give you something concrete to talk about with the person.",
  compareHeading: 'Reading it alongside a résumé',
  compareBody:
    'Git does not show decisions made in meetings, or work that left no record. What could not be observed is never treated as a score of zero.',
  compareResume: 'Résumé',
  compareResumeBody: 'Read the roles they held and the background.',
  compareTest: 'Practical task',
  compareTestBody: 'See how they approach a problem.',
  compareGriftBody: 'Follow the record of day-to-day changes and maintenance.',
  flowHeading: 'From the record to the referral',
  proofHeadingBefore: 'What we checked on ',
  proofHeadingAfter: ' public repositories',
  proofFailuresBefore: 'Number of repositories that failed to process: ',
  proofFailuresAfter:
    '. For test co-change, the difference between the group with an established testing culture and the group that relied heavily on AI did not reach the threshold we had set in advance.',
  proofNote:
    "These are our own internal measurements. Verifying the numbers cannot confirm unrecorded work or a person's ability.",
  proofSummary: 'See the measurement conditions and results',
  proofLink: 'Read the validation record on GitHub →',
  normsLink: 'Read the usage norms',
  metricsLink: 'See how to read the metrics',
  promisesHeading: 'Three promises',
  promise1: 'No scores.',
  promise1Body: ' Grift makes what to ask the person more concrete.',
  promise2: 'The numbers can be verified.',
  promise2Body:
    ' Use the same input range and commits, CLI version, metric definitions and settings.',
  promise3: 'The person decides what to share.',
  promise3Body:
    ' Ordinary measurement never sends records to us automatically. They can mask names or narrow down the items before handing the record over.',
  pricingHeading: 'Pricing and availability',
  pricingLink: 'See pricing and how a test deployment works →',
  pypiLink: 'See the package on PyPI →',
  faqHeading: 'Frequently asked questions',
  faqLink: 'See all FAQs',
  ctaHeading: 'Talk to us about where referrals are hard to explain',
  ctaBody:
    "Cor.Inc., the company behind Grift, takes inquiries through its AI reception. For the first conversation, you do not need candidates' personal information, actual code, confidential materials or credentials.",
  ctaContactLink: 'Before you contact us',
  asOf: 'Information as of',
  howtoName: 'How to refer an engineer with evidence, using Grift',
  howtoDescription:
    'Five steps, from the candidate running the Grift CLI on their own computer and sharing verifiable facts to the sales team making a referral with the evidence behind it.',
};
