import { griftCliEn as griftCli } from './site';
import { corCta } from '@/lib/cor-cta';
import type { home as homeJa } from '../ja/home';

/** トップ（/en/）の文。日本語は ja/home.ts。 */
const audiences = [
  {
    id: 'for-sales',
    label: 'For staffing teams',
    title: 'What can you tell a client?',
    body: 'A candidate shared a record of a personal booking service. Which changes can you describe in the referral, and which responsibilities do you still need to confirm?',
    linkLabel: 'Read about a recruiter writing a referral →',
    story: '/en/column/story-recommendation-reason/',
  },
  {
    id: 'for-hiring',
    label: 'For hiring teams',
    title: 'Prepare for a technical interview',
    body: 'When the recruiter and the engineering lead work in different time zones, a shared record can help them agree on what to ask about a fix.',
    linkLabel: 'Read about an interview across time zones →',
    story: '/en/column/story-inhouse-hiring-interview/',
  },
  {
    id: 'for-engineers',
    label: 'For engineers',
    title: 'What did five years of Java involve?',
    body: 'Pick a project you can share. Walk through one change you made and explain which parts of your work have to stay private.',
    linkLabel: 'Read about a remote Java application →',
    story: '/en/column/story-java-5-years/',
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
    description: griftCli.releaseNote,
    href: griftCli.github,
    cta: 'See the Grift CLI on GitHub',
  },
  {
    name: 'Test deployment (PoC)',
    price: 'By request',
    description:
      'Open to staffing firms, SES firms and companies that build their own software. Tell us the roles and the number of candidates, and we will suggest a scope and a cost.',
    href: corCta.griftTrial('grift-lp-pricing-trial', 'en'),
    cta: 'Ask about a test deployment',
  },
  {
    name: 'Interface for recruiters and hiring teams',
    price: 'In preparation',
    description:
      'We aim to release it in 2027, based on the results of test deployments. The price has not been set.',
    href: null,
    cta: null,
  },
];

// 値は ja/home.ts と同じ出力の例（v1.1.2 の grift me）。CLI の出力は日本語が中心なので、ここでは訳して示す。
const areas = [
  { label: 'Server side', count: 28 },
  { label: 'Tests', count: 23 },
  { label: 'Docs', count: 7 },
];
const total = 60;
const viewpoint = 'How they prioritized quality and refactoring during long-term maintenance';
const outputFunnel =
  'Breakdown: 60 commits found → 58 changes by the author (excluded 1 merge and 1 commit with no file changes)';
const outputSummaryHeading = '1. Summary of work and style';
const outputSummary: (typeof homeJa)['outputSummary'] = [
  { label: 'Main language and areas', value: 'py / server-side logic (28, 48%), docs (7, 12%)' },
  {
    label: 'Tests and checks',
    value: 'Test co-change in the same commit 0% (0 of 28), test-only changes 23',
  },
  {
    label:
      'Reference values from public validation data (per repository, v2026.11, 68 of 117 measured)',
    value:
      'Overall median 14% (interquartile range 5 to 28%) / public OSS with a testing culture (group A, n=18) median 24%',
  },
  {
    label: 'Change size and kind',
    value:
      'Median 18 lines (IQR 12), 2 files (IQR 1) | edits to existing files 84%, new files 31% | fixes within 21 days 0%, re-edits (polishing) 21% (n=28)',
  },
];
const outputTraitsHeading =
  '2. Behaviors that met the conditions (extracted with fixed thresholds)';
const factSheets: (typeof homeJa)['factSheets'] = [
  {
    title: '[Composite observation] Long-term, regular maintenance',
    rows: [
      ['Evidence', 'Changes in 23 of 23 months (100%) from 2024-01 to 2025-11, 58 changes'],
      ['Confidence', 'Low (n=58)'],
      ['Last year', '31 of 58 (53%)'],
      [
        'Threshold',
        'At least 20 changes, a period of at least 12 months, active in at least 50% of months',
      ],
    ],
  },
  {
    title:
      '[Single observation] Low share of same-commit test updates (share ≤ 5%: tests updated separately, or checked by other means)',
    rows: [
      ['Evidence', 'Tests updated in the same commit: 0 of 28 (0%) / test-only changes: 23'],
      ['Confidence', 'Low (n=28)'],
      [
        'Threshold',
        'Same-commit test updates ≤ 5% of production code changes (at least 20 production changes)',
      ],
    ],
  },
  {
    title: '[Single observation] Changes mostly to existing files (share ≥ 70%)',
    rows: [
      ['Evidence', 'Edits to existing files: 49 of 58 (84%)'],
      ['Confidence', 'Low (n=58)'],
      ['Threshold', 'Share of commits that edit existing files ≥ 70% (at least 20 commits)'],
    ],
  },
];
const outputTableHeading = '3. Projects covered';
const outputExample: (typeof homeJa)['outputExample'] = [
  { label: 'Repository', value: 'my-app', strong: true },
  { label: 'Language', value: 'py' },
  { label: 'Real changes (period)', value: '58 (24-01..25-11)', nowrap: true },
  { label: 'Main areas (top 2)', value: 'server-side logic (48%), docs (12%)' },
  { label: 'Test co-change (+test-only)', value: '0% (+23)', nowrap: true },
  { label: 'Median size / existing-file edits', value: '18 lines, 2 files / 84% edits' },
  { label: 'History structure', value: 'linear' },
];
const outputViewpointsHeading = '4. Points to confirm in interviews and self-review';
const outputViewpoints = [
  viewpoint,
  'Whether tests were added in separate commits, or how else they checked the code (manual QA, type checking, monitoring and so on)',
  'How they handled technical debt and refactoring while maintaining and improving existing code',
];

const comparison: (typeof homeJa)['comparison'] = [
  { label: 'Project', value: 'my-app' },
  { label: 'Category', value: 'Major' },
  { label: 'Primary language', value: 'py' },
  { label: 'Author / total changes', value: '58 / 81' },
  { label: 'Main areas (top 2)', value: 'Server-side logic (48%), docs (12%)' },
  { label: 'Tests changed in the same commit', value: '0% (0 of 28)' },
  { label: 'Test-only changes', value: '23' },
  { label: 'Change size (median and IQR)', value: '18 lines (IQR 12) / 2 files (IQR 1)' },
  { label: 'Edited / new files', value: 'Edited 84% / new 31%' },
  { label: 'Period', value: '2024-01 to 2025-11' },
  { label: 'History', value: 'Linear' },
];

export const home: typeof homeJa = {
  audiences,
  otherStories: [
    { href: '/en/column/story-ai-activity/', label: 'What GitHub activity tells you about AI use' },
    { href: '/en/column/story-score-cutoff/', label: 'When a hiring cutoff crosses borders' },
  ],
  otherStoriesLabel: 'More hiring guides',
  flowSteps,
  faqPreview,
  pricingCards,
  areas,
  total,
  viewpoint,
  outputFunnel,
  outputSummaryHeading,
  outputSummary,
  outputTraitsHeading,
  factSheets,
  outputTableHeading,
  outputExample,
  comparison,
  outputViewpointsHeading,
  outputViewpoints,
  deckCta: (format, pages) => `Download the guide (${format}, ${pages} pages)`,
  title: 'Grift | Use Git history in interviews and referrals',
  titleTag: 'Grift | Use Git history in interviews and referrals',
  ogTitle: 'Use Git history in interviews and referrals | Grift',
  kicker: 'For staffing and in-house hiring teams',
  h1: 'Explain why you’d refer an engineer',
  lead: 'A résumé says “maintained the app.” What did that involve? Candidates run Grift on their computer to summarize their Git history and choose what to share. If they share test changes, ask what bug they wanted to prevent. Include their answer in your referral.',
  leadLink: 'See a sample interview question',
  cliPrice: 'Free',
  cliPriceNote: 'Runs locally',
  trialName: 'Test deployment (PoC)',
  trialPrice: 'By request',
  trialPriceNote: 'Recruiter interface in development',
  trialCta: 'Ask about a test deployment',
  receptionNote: 'Cor.Inc. handles inquiries through its AI assistant.',
  githubCta: 'See Grift CLI on GitHub',
  demo: {
    together: 'Production changes that also changed tests',
    separate: 'Changes to tests alone',
    unit: '',
    questionLabel: 'An interviewer might ask',
    question: 'What kind of bug were you trying to prevent with this test?',
    reading:
      'Tests may be committed separately. A zero here alone tells you little about coverage.',
  },
  viewpointNote:
    'Interview topics appear only if Grift has a record of consent for the identity the person claimed.',
  cliDetailSummary: 'Try Grift CLI and explore a sample report',
  cliFigureLabel: 'Grift CLI commands and sample results',
  cmdInstall:
    'With uv installed, run these commands in your repository. Check the email addresses and counts before typing yes.',
  cmdTry: 'Try it once without installing Grift or setting PATH',
  cmdMulti: 'Scan several repositories under a parent directory',
  windows: 'Windows installation and PowerShell troubleshooting',
  outputLabel: 'Sample grift me report',
  outputHeading: 'Start with about 15 lines of highlights',
  outputIntro:
    'In an interactive terminal, choose a number below the highlights. Options 1, 2 and 4 reuse the scan. Option 3 checks the data for a separate contribution. The examples here translate the Japanese output.',
  menuLabel: 'Choose a number to explore the sample',
  menu: [
    'Evidence and interview topics',
    'Project comparison',
    'Preview a contribution',
    'Full report',
  ],
  outputEvidence:
    'Each observation lists the evidence, confidence and, where applicable, the count for the last year. Single observations use one measure, composite observations combine several, and cross observations span repositories.',
  outputFull:
    'Use grift me --full to see the whole report at once. Here are four sections from a typical report of about 45 lines. The length depends on the history.',
  outputFilter:
    'Grift excludes merges and, depending on the settings, generated and vendored files. It also removes duplicate changes and inherited fork history when it can identify them.',
  outputTableLabel: 'Projects in the grift me report',
  outputReading:
    'The public results give context only. Never use them as hiring cutoffs. Change size refers to one commit. The IQR measures the spread of the middle half of the values.',
  comparisonHeading: 'Save the 11-column comparison',
  comparisonBody:
    'Save the table as Markdown, CSV or JSON. The example shows one Markdown row vertically. The author made 58 of the 81 changes across all contributors in the same period.',
  mdLabel: 'Save as Markdown (grift-projects.md)',
  csvLabel: 'Save 24 columns as CSV (grift-projects.csv)',
  contributeHeading: 'Preview anonymous statistics locally',
  contributeBody:
    'Contributing is optional. You can preview without saving a report first. The preview groups percentages into ten-point ranges and counts into logarithmic ranges. The number of contributors and the total commit count remain exact.',
  checksHeading: 'Five checks for information that should stay private',
  checks: [
    'Source code',
    'File paths',
    'Email addresses',
    'Repository names and URLs',
    'Author names',
  ],
  previewNote:
    'This command sends nothing. Review the preview before choosing whether to contribute. You can also choose one of three responses about how well the results reflect your experience.',
  sharing: 'Choose what to share and verify the numbers',
  glossaryLink: 'Look up contribution and disclosure terms',
  cmdVerifyReport: 'Check a repository report against the original Git history',
  cmdSave: 'Save the identity settings separately from the report',
  cmdVerify: 'Recompute using the same repository and identity settings',
  outputCaptionBefore: 'For details of the commands, see ',
  outputCaptionAfter: '.',
  scenariosHeading: 'How teams use a shared record',
  scenariosWho1: 'Grift is for sales teams and recruiters, ',
  scenariosWho2: 'people leading a move to in-house development,',
  scenariosWho3: ' and engineers themselves.',
  scenariosNavLabel: 'Uses by role',
  statusHeading: 'What you can try with a hiring team',
  statusNow: 'Free to use',
  statusNowBody:
    'Engineers review their Git history on their own computers and choose the fields to share. Grift uses no generative AI to calculate metrics.',
  statusNowLink: 'Explore the metrics and their limits',
  statusNowGithub: 'Read the guide on GitHub',
  statusTrial: 'Open for inquiries',
  statusTrialBody:
    'For a maintenance role, we can review the job description and a shared record with your team, then work through a referral or interview questions together.',
  statusNext: 'In development',
  statusNextName: 'Interface for recruiters and hiring teams',
  statusNextBody:
    'We are working on a way to compare role requirements with a shared record. We are aiming for 2027, subject to feedback from test deployments.',
  statusNextLink: 'See availability and pricing',
  whoTerm: 'Who uses it',
  whoBody:
    'Staffing and SES sales teams, recruiters at companies that build their own software, people leading a move to in-house development, and engineers themselves.',
  whoPhrase: 'in-house development',
  valueNote:
    'Cor.Inc. builds tools that let people discuss a shared set of facts. With Grift, a candidate can use a specific change to explain a decision.',
  compareHeading: 'Ask about work that Git can’t show',
  compareBody:
    'Git does not show decisions made in meetings, or work that left no record. What could not be observed is never treated as a score of zero.',
  compareResume: 'Résumé',
  compareResumeBody: '“Maintained a payments service” names a responsibility.',
  compareTest: 'Practical task',
  compareTestBody: 'Watch how the candidate investigates a bug you give them.',
  compareGriftBody: 'Look at a real change and ask how they tested it.',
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
  promise1Body: ' Use the record to ask about a specific change.',
  promise2: 'Repeatable results.',
  promise2Body:
    ' Run grift verify with the same scope, commits, CLI version, definitions and settings.',
  promise3: 'Local by default.',
  promise3Body:
    ' Routine measurement sends nothing. Engineers decide which fields to include and which names to mask.',
  pricingHeading: 'Pricing and availability',
  pricingLink: 'See pricing and how a test deployment works →',
  pypiLink: 'See the package on PyPI →',
  faqHeading: 'Frequently asked questions',
  faqLink: 'See all FAQs',
  ctaHeading: 'Try Grift with your hiring team',
  ctaBody:
    "Cor.Inc. handles inquiries through its AI assistant. For the first conversation, you do not need candidates' personal information, actual code, confidential materials or credentials.",
  ctaContactLink: 'Before you contact us',
  asOf: 'Information as of',
  howtoName: 'How to refer an engineer with evidence, using Grift',
  howtoDescription:
    'Five steps, from the candidate running the Grift CLI on their own computer and sharing verifiable facts to the sales team making a referral with the evidence behind it.',
};
