import { tepFacts } from '@/config/tep';
import type { tepPage as tepPageJa } from '../ja/tep-page';
import { griftArticlesEn as griftArticles, griftCliEn as griftCli } from './site';
import { tepEn } from './tep';

/** /en/tep/ の文。日本語は ja/tep-page.ts。 */
const example = tepFacts.cochangeExample;
const qiitaArticle = griftArticles.find((article) => article.platform === 'Qiita');
const { reportOpening } = tepEn;
const tool = (id: string) => {
  const found = tepEn.alignmentTools.find((item) => item.id === id);
  if (!found) throw new Error(`src/i18n/en/tep-page.ts: no alignment tool "${id}"`);
  return found;
};

const tocItems = [
  { id: 'why', label: 'Why I made it' },
  { id: 'what', label: 'What TEP looks at' },
  { id: 'how', label: 'Rules for counting' },
  { id: 'not', label: 'What it does not do' },
  { id: 'compare', label: 'Versus self-report assessments' },
  { id: 'use', label: 'How to use it' },
  { id: 'next', label: 'What to read next' },
];

const rules = [
  {
    title: 'Show how it was counted, and out of how many',
    body: `Every number comes with “how many out of how many,” the version of the counting method, and the point in the history that was counted. For example, say that of ${example.denominator} commits that changed production code, ${example.numerator} also changed tests. As a rate alone that is ${example.ratio}, but TEP keeps it in a form you can read as “${example.numerator} of ${example.denominator}.” When fewer than ${tepFacts.minCount} items were counted, only the count is shown, not a rate.`,
  },
  {
    title: 'Say so when something cannot be seen',
    body: 'When something could not be counted, for example because there is no record, there are too few items or no test setup was found, it is not turned into zero. It is shown as “not observed,” with the reason. Private work, or time away from git for childcare or illness, is not read as a lack of experience. Article 1 of the usage norms sets this out.',
  },
  {
    title: 'Verify the numbers under the same conditions',
    body: `${griftCli.measurement}${griftCli.verification}The result is one of three: VERIFIED, MISMATCH or CANNOT_VERIFY.`,
  },
  {
    title: 'Sentences, too, are chosen from the numbers by a fixed table',
    body: `${reportOpening.body}${reportOpening.consent}`,
  },
  {
    title: 'Measured locally, and the person decides what to share',
    body: `${griftCli.dataHandling}The person decides whether to share, and which repositories to include. They can also mask repository and author names (--anonymize) or limit the items they hand over (--disclosure-level). That a selection was made is also recorded, in a form the recipient can see.`,
  },
];

const compareRows = [
  {
    aspect: 'Based on',
    selfReport: "The person's own answers to questions",
    tep: 'The record of changes kept in git',
  },
  {
    aspect: 'How easy it is to game',
    selfReport:
      'The result depends on how you answer, and you can answer as the person you want to appear to be',
    tep: 'The volume of records can be increased (recording a small change every day raises the number of days with changes). TEP does not turn volume into a score. It separates whose change it was and shows the counts. If a report is altered, recomputing it reveals the mismatch',
  },
  {
    aspect: 'Labels',
    selfReport: 'You are given the name of a type',
    tep: 'No type or grade names. It shows the values and the counts, and even its sentences are chosen from those numbers by a fixed table',
  },
  {
    aspect: 'Comparable with a role',
    selfReport:
      'The result describes personality, which is a different yardstick from the work a role calls for',
    tep: 'Can be set beside the parts of the work, types of tests and pace of changes a role calls for, item by item',
  },
];

const exampleRows = [
  {
    item: 'Server-side changes',
    required: 'Required',
    observed: '12 of 31',
    comparison: 'Overlap',
  },
  {
    item: `Days with recorded changes in the last ${tepFacts.rhythmWindowDays} days`,
    required: '20 days or more',
    observed: '14 days',
    comparison: 'Outside the range',
  },
  { item: 'Integration tests', required: 'Required', observed: '0', comparison: 'Zero' },
  {
    item: 'Review records and similar (exported from GitHub or other services)',
    required: 'Required',
    observed: 'Not handed over',
    comparison: 'Not observed',
  },
  {
    item: 'Data changes',
    required: 'Not written',
    observed: '3 of 31',
    comparison: 'Not required',
  },
];

const salesSteps = [
  {
    title: 'Ask the candidate to run it',
    body: 'Ask the candidate to run the Grift CLI on their own computer. They decide whether to share, and which repositories to include.',
  },
  {
    title: `Write down what the role calls for (${tool('project').command})`,
    body: tool('project').description,
  },
  {
    title: `Set it beside the candidate's record (${tool('align').command})`,
    body: tool('align').description,
  },
  {
    title: 'Decide what to ask in the interview',
    body: '“Outside the range” and “zero” do not mean a lack of ability. Use the comparison as a way in to asking what was going on.',
  },
  { title: `Look at the team (${tool('team').command})`, body: tool('team').description },
];

const engineerSteps = [
  `Install it with ${griftCli.installCommand}, then run ${griftCli.firstRunCommand} inside a repository. The email addresses to be counted and the number of commits appear on screen. If they are yours, type yes to record your consent. You then get one page for yourself: the areas you handled, how you add tests, the size of your changes, tendencies that appear, and points to confirm in an interview. To look back over several repositories, list their locations after grift me.`,
  'Check whether the numbers match your own experience. If the numbers alone could be misread, or something looks off, tell us in GitHub Issues.',
  'You decide whether to share, and which repositories to include. Even for a private repository, you can hand over only the aggregated values. You do not have to show anyone your code.',
  `${griftCli.verification}“Not observed” means it could not be counted. The report says nothing about private work or about periods that are not in git.`,
];

export const tepPage: typeof tepPageJa = {
  tocItems,
  rules,
  compareRows,
  exampleRows,
  salesSteps,
  engineerSteps,
  nextReads: [
    {
      href: griftCli.metricsGuide,
      label: 'How to read the metrics (metrics-guide)',
      detail: 'For each number, what it tells you and what it does not (GitHub).',
      external: true,
    },
    {
      href: griftCli.norms,
      label: 'Usage norms',
      detail: 'Seven articles that set the conditions for calling a use TEP (GitHub).',
      external: true,
    },
    {
      href: '/faq/',
      label: 'FAQ',
      detail: 'How it measures, data and consent, pricing and getting started.',
      external: false,
    },
  ],
  stories: [],
  articleReads: qiitaArticle
    ? [
        {
          href: qiitaArticle.url,
          label: `The technical article on ${qiitaArticle.platform} (in Japanese)`,
          detail: `By ${qiitaArticle.author}, our representative: what Grift counts, and what it cannot say.`,
          external: true,
        },
      ]
    : [],
  noteLink: (platform) => `I wrote about this in more detail on ${platform} (in Japanese)`,
  tags: ['Grift', 'TEP', 'git', 'usage norms'],
  listSeparator: ', ',
  title: 'What is TEP?',
  titleTag: 'What is TEP? How Grift counts, and its limits',
  ogTitle: 'What is TEP? | Grift',
  description:
    'What Grift counts from git history, and what it does not: observations, sample sizes, terms and steps. No generative AI is used in measurement.',
  breadcrumb: 'What is TEP?',
  h1: 'A method for extracting verifiable facts from git history',
  intro1:
    'TEP (Technical Evidence Pipeline) is the method Grift uses to extract verifiable facts from git history. It shows which records were counted and how, and whoever receives the result can verify it under the same conditions.',
  intro2:
    'It assigns no scores or rankings. It sets the record side by side with what a role calls for, item by item, so that you know what to ask in the interview.',
  whyHeading: 'Why I made TEP',
  why1: 'On August 12, 2026, my GitHub contribution graph showed 280 contributions in a single day. From August 1 to 23, it was 2,907. GitHub counts issues, pull requests and reviews as well as commits.',
  why2: 'By then it was clear enough that AI can increase volume. But what do those 280 contributions tell you about me?',
  why3: 'What did I build? When I changed production code, did I touch the tests too? Did I start something new, or maintain something someone else had made? Did I work alone or with a team? The shade of green on the graph does not tell you any of that.',
  why4: "“5 years of Java” on a skill sheet is the same. You can see how long someone has worked with Java, but the number alone does not show what they did in those five years. And what a résumé says is hard to check when all you have is the person's own word.",
  why5: 'Time and volume are facts we need. But reading them directly as skill is wrong. So I made a method that extracts only the facts you can verify from git history. That is TEP.',
  why6: "A blood pressure reading at a health check is not a grade. What is right depends on the person and the situation. How an engineer works is similar: each role calls for something different. I want people to be able to see what a role calls for and what the person's record shows side by side, not a list sorted by score. TEP is a method for doing that.",
  whatHeading: 'What TEP looks at',
  what1:
    'TEP reads only git history. Git is the tool engineers use to record changes to code. It keeps who changed which file and when, one change at a time. Each of those changes is called a commit, and the place where the records are kept is called a repository.',
  what2: 'Open an item to see what is counted and what the numbers cannot tell you.',
  canTell: 'What it tells you',
  cannotTell: 'What it does not tell you',
  cliName: 'In the CLI output: ',
  termsSummary:
    'Glossary (wording on this page, terms used on this site, and names in the CLI output)',
  termsIntro:
    'Use this when you read the CLI output or its documentation. Other pages on this site add the terms in the middle column in parentheses.',
  termsLabel: 'Glossary',
  termsCaption: 'Wording on this page, terms used on this site, and names in the CLI output',
  termPlain: 'Wording on this page',
  termSite: 'Term on this site',
  termCli: 'Name in the CLI output',
  termSitePrefix: 'Term on this site: ',
  howHeading: 'Rules for counting',
  notHeading: 'What TEP does not do',
  not1: 'TEP does not produce a single combined score, a ranking of people, a pass or fail, or a recommendation such as “refer this person.” Rounding different observations into one number erases what was counted and out of how many. When the record is compared with what a role calls for, it is not summed up into a total or a recommendation either. People make the decision.',
  not2: 'There are also rules for how it may be used. Screening people out on numbers alone, reading a missing record as a lack of experience, measuring other people without their consent, and using it as a scorecard that constantly compares people in an organization are all uses that the usage norms (seven articles) do not allow to be called TEP.',
  normsLink: 'Read the usage norms',
  compareHeading: 'How it differs from self-report assessments',
  compareIntro:
    'Like self-report personality assessments such as MBTI, TEP does not rank people. The difference is what it is based on and what it produces.',
  compareLabel: 'Comparison of self-report personality assessments and TEP',
  compareCaption: 'Self-report personality assessments and TEP compared',
  compareAspect: 'Aspect',
  compareSelf: 'Self-report personality assessment (MBTI and similar)',
  compareNote:
    'This is not about which is better. A self-report assessment helps you learn how a person sees themselves. TEP is a way for the recipient to check how someone worked, from what remains in git. They are tools for different purposes.',
  useHeading: 'How to use it',
  useSalesHeading: 'For staffing and SES sales teams, and people in charge of the role',
  useSalesSummary: 'Steps and commands, from asking the candidate to share to the interview',
  exampleNote: 'This is how a comparison looks with sample data.',
  exampleNoteBody:
    " It shows where the role's requirements and the candidate's record overlap, and what to ask about in the interview.",
  exampleLabel: 'Comparison table with sample data',
  exampleCaption: "Sample data: a role's requirements and a candidate's record side by side",
  exampleItem: 'Item',
  exampleRequired: 'Required by the role',
  exampleObserved: "Candidate's record",
  exampleComparison: 'Result',
  exampleReading:
    'From the item marked “outside the range,” you can ask, “What was the last half year like for you?” Even if integration tests show “zero,” the person may have written them in another repository or in private work. The comparison is not an answer. It helps you decide what to ask.',
  useSalesNow:
    'For now, this is done with the CLI. We are preparing a screen for sales ahead of test deployments (PoC).',
  trialCta: 'Ask about a test deployment',
  useEngineersHeading: 'For engineers',
  useEngineersSummary: 'How to install the Grift CLI and check the result on your own computer',
  githubCta: 'See the Grift CLI on GitHub',
  issuesCta: 'Tell us in Issues if something looks off',
  nextHeading: 'What to read next',
  authorHeading: 'Who wrote this page',
  ctaHeading: 'Try it in your own referrals and hiring',
  ctaLead:
    "Staffing firms, SES firms and companies that build their own software can ask about a test deployment (PoC) through Cor.Inc.'s AI reception. Engineers can try the CLI from GitHub right away.",
  faqCta: 'See the FAQ',
};
