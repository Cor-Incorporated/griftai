import { tepFacts } from '@/config/tep';
import { faqProcedure, type faq as faqJa } from '../ja/faq';
import { griftCliEn as griftCli } from './site';
import { cochangeCountNote, standaloneTestDefinition, tepEn } from './tep';

const { reportOpening, comparisonSummary, validationText } = tepEn;

const faqSections: (typeof faqJa)['faqSections'] = [
  {
    id: 'about-grift',
    name: 'About Grift',
    faqs: [
      {
        question: 'What is Grift?',
        answer:
          "It is an open-source command-line tool (the Grift CLI) that extracts verifiable facts from an engineer's git history. It gives no scores or rankings. Whoever receives a report can verify its numbers by matching the measurement conditions. Cor.Inc. develops and publishes it.",
      },
      {
        question: 'Who is it for?',
        answer:
          'It is for sales teams at staffing and SES (contract engineering) firms who want to explain, with evidence, why they are referring someone; for recruiters at companies that build their own software who want to check, from records the candidate shares, what kind of work the person has done; and for engineers who want to add verifiable facts to their résumé. People leading a move to in-house development can also use it when hiring in-house engineers.',
      },
      {
        question: 'What is TEP?',
        answer:
          "TEP stands for Technical Evidence Pipeline, the name of the method Grift uses. From an engineer's git history, it extracts facts such as whose change it was, which parts were changed and at what pace, and whether tests were changed too. It assigns no scores or rankings. Only uses that follow the usage norms may be called “TEP compliant.”",
        link: { href: '/tep/', label: 'What is TEP? (the thinking behind it, and how to use it)' },
      },
      {
        question: 'Is this different from the earlier “Grift” AI estimation tool?',
        answer:
          'It is the same product with a new direction. Grift started in February 2026 as a web app that supported estimates. In August we split the measurement part out as a CLI, and in September we shut down the web app. We now work on the CLI that extracts verifiable facts from git history, and on support for referrals by staffing firms.',
      },
    ],
  },
  {
    id: 'how-it-works',
    name: 'How it measures',
    faqs: [
      {
        question: 'Does AI evaluate engineers?',
        answer:
          'No. No AI (LLM) is used in measurement. There is also no single combined score, ranking, pass or fail, or grade. What comes out are values with “how many out of how many” attached (observed values), and people make the decision.',
      },
      {
        question: 'What does it observe?',
        answer: `Grift uses ${tepFacts.originClassCount} categories to identify the origin of changes and a separate set of ${tepFacts.surfaceCount} categories for areas of work, such as UI, server code and documentation. It reports the median and interquartile range for lines and files changed per commit. Test co-change is the share of production changes that included tests in the same commit. The count of standalone test changes appears alongside it because teams sometimes commit tests separately. ${standaloneTestDefinition}`,
        link: {
          href: '/tep/#what',
          label: 'What TEP looks at (and what each item does not tell you)',
        },
      },
      {
        question: 'What kind of sentences appear in the report?',
        answer: `${reportOpening.body}${reportOpening.consent}`,
        link: { href: '/tep/#how', label: "TEP's rules for counting" },
      },
      {
        question: 'How is the record compared with what a role calls for?',
        answer: `The side with the role writes down, item by item, the parts of the work, the types of tests, the pace of changes and so on that it calls for (grift project). grift align sets those requirements beside the candidate's record, item by item, and shows each as ${comparisonSummary}. It does not calculate a total score, a ranking, or a pass or fail. ${reportOpening.alignQuestions}“Outside the range” does not mean a lack of ability. It helps you decide what to ask in the interview. For a team (grift align --team), it shows only how many people meet each requirement, and teams of fewer than ${tepFacts.minTeamSize} are not aggregated.`,
        link: { href: '/tep/#use', label: 'How to use it, with an example' },
      },
      {
        question: 'What conditions need to match to reproduce the same numbers?',
        answer: `${griftCli.measurement}${griftCli.verification}The result is one of three: VERIFIED, MISMATCH or CANNOT_VERIFY.`,
      },
      {
        question: 'Does it put people with few commits, or mostly private work, at a disadvantage?',
        answer: `What could not be observed is shown as “not observed,” with a reason, not as “no experience.” ${cochangeCountNote} The usage norms prohibit holding work that git does not show, or a private work history, against someone.`,
      },
      {
        question: 'How do you check that the metrics are reliable?',
        answer: validationText.faq,
        link: { href: griftCli.validation, label: 'Detailed validation figures' },
      },
    ],
  },
  {
    id: 'privacy',
    name: 'Data and consent',
    faqs: [
      {
        question: 'Is my repository or code sent anywhere?',
        answer: griftCli.dataHandling,
      },
      {
        question: 'Can I mask repository and author names before sharing?',
        answer: `Yes. ${griftCli.anonymize}Note that the identity file you hand over for verification still contains an ID made from the author name. To mask that ID as well, specify another one with --id.`,
      },
      {
        question: 'Can I limit the items I share?',
        answer: `Yes. ${griftCli.disclosure}The recipient can run grift verify with the same range kept in the record.`,
      },
      {
        question: 'Can I check the content before submitting measurement results?',
        answer: `${griftCli.contributeDryRun}Submissions go to a public GitHub repository.`,
      },
      {
        question: 'Can I use it on private repositories?',
        answer:
          'Yes. You measure on your own computer and share only the aggregated values you choose. If you are only passing on aggregated values, you do not need to show the code. A recipient who has the same repository on their own computer can verify the numbers.',
      },
      {
        question: 'Can I measure someone else without their consent?',
        answer:
          'The usage norms define analyzing an individual without consent as non-compliant. Test deployments also assume that the candidates themselves run the tool and share the results.',
      },
      {
        question: 'Does the identity file handed over for verification contain email addresses?',
        answer:
          "It does not contain raw email addresses. It contains an ID for the person, values computed from the email addresses (SHA-256), and the record of the person's consent. A recipient who has the same repository can recompute the numbers with grift verify.",
      },
    ],
  },
  {
    id: 'pricing',
    name: 'Pricing and getting started',
    faqs: [
      {
        question: 'How much does it cost?',
        answer:
          'The Grift CLI is free (MIT License). Test deployments (PoC) for staffing firms, SES firms and companies that build their own software are quoted individually, based on scope and volume. We aim to release the report viewer for sales and hiring teams in 2027. Pricing is still undecided.',
      },
      {
        question: 'How do I get started?',
        answer: `${griftCli.releaseNote} With Git and uv available, install with ${griftCli.installCommand}. Run ${griftCli.firstRunCommand} in a repository where you have committed changes. Check your email addresses and counts, then type yes to consent. To try it once with uv, use ${griftCli.tryCommand}.`,
        link: { href: '/faq/#windows', label: 'Windows setup and troubleshooting' },
      },
      {
        question: 'What will I see when I run it?',
        answer: `${griftCli.menu}To read the full report (about 45 lines) immediately, run ${griftCli.fullCommand}.`,
      },
      {
        question: 'Can I compare projects and save the results?',
        answer: `Pass a parent folder, as in ${griftCli.multiRepoCommand}. In that folder, run ${griftCli.outputCommand} to save an 11-column comparison to grift-projects.md. Run ${griftCli.csvCommand} for a 24-column export to grift-projects.csv.`,
      },
      {
        question: 'How can I verify the numbers in a JSON report?',
        answer: `For a repository report, run ${griftCli.verifyCommand} in a folder with the original history. For a personal report, also pass the saved identity file with --identity. For several repositories, list them in the original order with --repos.`,
        link: { href: griftCli.github, label: 'Files and commands for verification' },
      },
      {
        question: 'Can I still sign up for Team Beta or Estimate Audit?',
        answer:
          'No. We withdrew them in October 2026 and no longer take new applications. If you have questions about an earlier plan, please use the AI reception.',
      },
    ],
  },
  {
    id: 'windows',
    name: 'Windows setup',
    faqs: [
      faqProcedure('How do I start in PowerShell on Windows?', [
        {
          text: 'Open PowerShell with standard permissions. If you select “Run as administrator”, winget may refuse to install uv.',
        },
        {
          text: 'Run this command to install uv. Close the window with the × in the top right and reopen it.',
          commands: [griftCli.windowsUvCommand],
        },
        {
          text: 'Run these two commands in order to install Grift CLI and add its location to PATH.',
          commands: [griftCli.installCommand, griftCli.updateShellCommand],
        },
        {
          text: 'Close the entire Windows Terminal or PowerShell window with the × and reopen it. Go to your Git repository, check the version and run Grift.',
          commands: [griftCli.versionCommand, griftCli.firstRunCommand],
        },
      ]),
      {
        question: 'Old Python settings keep pip from working. Should I reinstall Python?',
        answer:
          'No. Leave your existing Python installation in place. uv installs Grift CLI without pip and sets up a separate Python if needed.',
      },
      {
        question: 'Windows cannot find grift after installation. What should I do?',
        answer: `Run ${griftCli.updateShellCommand}. Closing only the tab may leave PATH unchanged. Close the whole window with the × in the top right, reopen it and run ${griftCli.versionCommand}.`,
      },
      {
        question: 'Can I try Grift before PATH updates?',
        answer: `If uv is available, run ${griftCli.tryCommand} in your Git repository. The Grift CLI installation folder does not need to be on PATH.`,
      },
    ],
  },
];

/** /en/faq/ の文。日本語は ja/faq.ts。 */
export const faq: typeof faqJa = {
  faqSections,
  title: 'FAQ: Grift, verifiable facts from git history',
  titleTag: 'FAQ | Consent, data handling and cost | Grift',
  ogTitle: 'FAQ | Grift',
  description:
    'Do candidates need to consent? Is code sent anywhere? Does AI judge people? What does it cost? Answers for sales, HR and engineers.',
  breadcrumb: 'FAQ',
  h1: 'Questions before you use Grift',
  subtitle: 'Answers to what people usually want to check before using Grift (Grift CLI).',
  navLabel: 'Question categories',
  ctaHeading: 'Test whether it works in your own referrals and hiring',
  ctaLead:
    'Tell us how you refer or hire today, and we will suggest a scope for the test and quote it individually. You do not need to share candidate names, source code, confidential documents or credentials for the first discussion.',
  trialCta: 'Ask about a test deployment',
  githubCta: 'See the Grift CLI on GitHub',
  pricingCta: 'See pricing and availability',
};
