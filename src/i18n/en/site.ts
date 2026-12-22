/**
 * サイトの事実の英語（config/site.ts・documents.ts・author.ts の英語版）。
 * 版・日付・URL・ページ数は日本語と同じ値を読み、ここには文だけを書く。
 * 用語と言い回しは Grift Product Guide（英語の資料）と cor-jp.com の英語ページにそろえる。
 */
import { company, founder } from '@/config/author';
import { griftCliDeck, griftCliDeckEn } from '@/config/documents';
import { griftArticles, griftCli } from '@/config/site';

export const description =
  "Grift is an open-source tool that extracts verifiable facts, such as the number and period of changes, from an engineer's git history. Staffing and SES sales teams and in-house recruiters use the records a person chooses to share to decide what to ask in interviews. It gives no scores or rankings.";

export const author = 'Cor.Inc.';

const { version, stableVersion } = griftCli;

export const griftCliEn: { [K in keyof typeof griftCli]: string } = {
  ...griftCli,
  alphaNote: `v${version} is an alpha (pre-release). If you do not pin a version, the stable v${stableVersion} is installed, and grift me is not available in it. The report is written mainly in Japanese.`,
  sampleNote: `This is the result of running v${version} on a sample repository. The output is translated from Japanese.`,
  measurement:
    'No AI (LLM) is used in measurement. With the same input range and commits, Grift CLI version, metric definitions and settings, the numbers come out the same. ',
  verification:
    "You can verify the numbers in a report with grift verify. It does not verify the interview text or the person's ability. ",
  dataHandling:
    'Ordinary measurement runs on your own computer, and results are never sent to Cor.Inc. automatically. Some operations do go online when you ask for them, such as fetching data from a public repository. ',
  anonymize:
    'Add --anonymize to grift me or grift repo, and repository names, author names and the names of dependencies outside the list of major public packages are replaced with serial numbers or counts. This applies to both the report for reading (Markdown) and the data for verification (JSON), and the result can still be verified with grift verify. ',
  disclosure:
    'With --disclosure-level you can choose how much to include: minimal, standard or full. If you do not specify it, the level is full and everything is included. For items you decide to leave out, the value is removed from the JSON as well and replaced with “not observed,” with the reason that it is outside the disclosed range. ',
  contributeDryRun:
    'grift contribute is the command for submitting measurement results as data for validation. With --dry-run, it shows on screen the full content to be submitted and the result of checking that it contains no code, file paths, email addresses, repository names or author names. Nothing is written to a file or sent. ',
  pythonRequires: '3.11 or later',
  norms: griftCli.norms.replace('/docs/', '/docs/en/'),
  metricsGuide: griftCli.metricsGuide.replace('/docs/', '/docs/en/'),
  validation: griftCli.validation.replace('/docs/', '/docs/en/'),
};

export const griftArticlesEn = griftArticles.map((article) => ({
  ...article,
  author: 'Kousuke Terada',
}));

export const deckEn = griftCliDeckEn satisfies { [K in keyof typeof griftCliDeck]: unknown };

export const founderEn = {
  ...founder,
  name: 'Kousuke Terada',
  jobTitle: 'Representative Director',
  profileUrl: 'https://cor-jp.com/en/about/#founder-story',
  bio: 'A music college graduate who worked in sales for a musical instrument maker and then in corporate sales at a fast-growing staffing services company before moving into IT. He works on bridging technology and language.',
};

export const companyEn = {
  ...company,
  name: 'Cor.Inc.',
  profileUrl: 'https://cor-jp.com/en/company/',
  lead: 'Cor.Inc. is based in Fukuoka and helps companies across Japan build in-house capabilities. We support clients from planning the work and training staff to setting up the development environment, so that they can keep improving on their own. We also develop Grift and software for smart glasses for factories.',
};
