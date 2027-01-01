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

const { version } = griftCli;

export const griftCliEn: { [K in keyof typeof griftCli]: string } = {
  ...griftCli,
  releaseNote: `Grift CLI v${version} was released on December 29, 2026. The report is mainly in Japanese.`,
  sampleNote: `This is the result of running v${version} on a fictional repository. The output is translated from Japanese.`,
  measurement:
    'No AI (LLM) is used in measurement. With the same input range and commits, Grift CLI version, metric definitions and settings, the numbers come out the same. ',
  verification:
    "With the original Git history and the person's identity file, grift verify can recompute the numbers in their JSON report. It cannot verify the text, someone's ability or who they are. ",
  dataHandling:
    'Ordinary measurement runs on your computer. Grift sends no data to Cor.Inc. automatically. It connects to the network only for actions you request, such as fetching public data or submitting statistics. ',
  menu: 'After you confirm consent in an interactive terminal, you get a summary of about 15 lines. Choose [1] for evidence and interview topics, [2] to view or save the comparison as Markdown, CSV or JSON, [3] to preview or volunteer anonymous statistics, or [4] for the full report. Options [1], [2] and [4] reuse the results. Option [3] runs a separate analysis of the repository you choose. ',
  anonymize:
    'Add --anonymize to grift me or grift repo to replace repository and author names with numbered IDs and mask remote URLs. Dependencies outside the list of major public packages appear as counts only. This applies to Markdown and JSON. You can still verify the anonymized JSON. ',
  disclosure:
    'Choose minimal, standard or full with --disclosure-level. The default is full. Grift omits withheld items from Markdown and replaces their values in JSON with “not observed”, giving the disclosure level as the reason. ',
  contributeDryRun:
    'Run grift contribute --dry-run to preview anonymous statistics without preparing a report. Metric values appear in bands of ten percentage points for rates and in ranges such as 5–19 for counts. The number of people and the number of commits in the population remain exact. Five checks look for code, file paths, raw email addresses, actual repository names and URLs, and author names. This command saves and sends nothing. You can choose whether to contribute and whether to answer one optional three-choice question about how well the result matches your experience. ',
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
