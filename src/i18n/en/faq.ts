import { tepFacts } from '@/config/tep';
import type { faq as faqJa } from '../ja/faq';
import { griftCliEn as griftCli } from './site';
import { tepEn } from './tep';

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
        answer: `From git history, it counts whose change it was (the person, other people, bots, generated files, records inherited from a fork, and so on), which parts were changed (${tepFacts.surfaceCount} categories such as UI, server side, data, tests and docs), the size of a single change (median lines and files), the pace of changes (days with recorded changes in the last ${tepFacts.rhythmWindowDays} days, and the gaps between changes), the share of changes that also touched tests and the types of tests, and what kind of repository it is (such as the number of people involved and the share of merge records). It also shows the share of changes reworked by a fix, but only as a record of tendency, not for pass or fail. When you ask for it, it also shows how recently the current code was written (code recency). Tendencies that combine two or three observations appear on the page for the person as well (some people have none). Every number comes with “how many out of how many,” and none of them defines a person's job or ability.`,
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
        answer: `What could not be observed is shown as “not observed,” with a reason, not as “no experience.” When fewer than ${tepFacts.minCount} items were counted, only the count is shown, not a rate. The usage norms prohibit holding work that git does not show, or a private work history, against someone.`,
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
        answer: `Yes. ${griftCli.contributeDryRun}`,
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
          'The Grift CLI is free (MIT License). Test deployments (PoC) for staffing firms, SES firms and companies that build their own software are quoted individually, based on scope and volume. We aim to release the full version for companies in 2027, and will announce the price once it is set.',
      },
      {
        question: 'How do I get started?',
        answer: `Engineers: install it with ${griftCli.installCommand}, then run ${griftCli.firstRunCommand} inside a repository. To try it once right now, without installing it or setting PATH, use ${griftCli.tryCommand}. To look back over several repositories together, pass the parent folder, as in ${griftCli.multiRepoCommand}, and export the table of all projects to CSV with ${griftCli.csvCommand}. ${griftCli.releaseNote} If you do not have a suitable Python, uv sets one up. Without uv, you can use pipx install ${griftCli.packageName} with Python ${griftCli.pythonRequires}. You can also run it without installing Python, using a Docker image built from the grift-cli repository. See the grift-cli README for the Docker steps and notes. Staffing firms, SES firms and companies that build their own software: ask about a test deployment (PoC) through Cor.Inc.'s AI reception.`,
      },
      {
        question: 'How do I get started on Windows?',
        answer: `Use PowerShell, in this order. First, open PowerShell with normal rights. If you choose “Run as administrator”, winget may refuse to install. Next, run ${griftCli.windowsUvCommand}, then close the window with the × at the top right and open it again. Then run ${griftCli.installCommand} and ${griftCli.updateShellCommand}, close Windows Terminal or PowerShell with the × once more, open it again, and run ${griftCli.firstRunCommand}.`,
      },
      {
        question:
          'On Windows, old Python settings are left over and pip does not work. Do I need to reinstall Python?',
        answer:
          'No. uv installs Grift CLI without pip, and if there is no suitable Python, it sets one up separately from the one you have. You can follow the steps above even while pip does not work.',
      },
      {
        question: 'On Windows, grift is not found right after installing it.',
        answer: `After running ${griftCli.updateShellCommand}, close the terminal completely with the × at the top right of the window, not just the tab, and open it again. The PATH setting takes effect in the reopened window. If grift is still not found, run ${griftCli.tryCommand}, which works without the PATH setting.`,
      },
      {
        question: 'Can I still sign up for Team Beta or Estimate Audit?',
        answer:
          'No. We withdrew them in October 2026 and no longer take new applications. If you have questions about an earlier plan, please use the AI reception.',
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
    'Tell us how you refer or hire today, and we will suggest a scope for the test and quote it individually.',
  trialCta: 'Ask about a test deployment',
  githubCta: 'See the Grift CLI on GitHub',
  pricingCta: 'See pricing and availability',
};
