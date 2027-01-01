/**
 * TEP の説明に使う言葉の英語（config/tep.ts の英語版）。
 * 数と CLI の名前は config/tep.ts から読み、ここには文だけを書く。並び順は日本語の一覧と同じで、
 * 数が合わなければ build を止める。用語は grift-cli の docs/en/metrics-guide.md と cor-jp.com の
 * scripts/i18n/grift-terms.mjs（検査値 = observed values など）にそろえる。
 */
import {
  disclosureTerms,
  formatValidationPercentage,
  patternFacts,
  tepAlignmentTools,
  tepComparisons,
  tepFacts,
  tepObservationGroups,
  validationFacts,
  type TepAlignmentTool,
  type TepComparison,
  type TepObservationGroup,
  type TepTerm,
} from '@/config/tep';

interface ObservationText {
  plain: string;
  site?: string;
  counts: string;
  cannotTell: string;
  cliNote?: string;
}

interface GroupText {
  question: string;
  note?: string;
  limit?: string;
  observations: ObservationText[];
}

export const cochangeCountNote = `If fewer than ${tepFacts.minCount} commits changed production code, the grift me summary shows counts and omits the test co-change rate.`;
export const standaloneTestDefinition =
  'Grift counts commits that changed tests without changing production code. These can also include changes to documentation or configuration files.';

const groupTexts: Record<string, GroupText> = {
  who: {
    question: 'Whose change it was',
    observations: [
      {
        plain: 'Whose change it was',
        site: 'attribution',
        counts: `Each commit (one recorded change) is sorted into one of ${tepFacts.originClassCount} classes and counted: changes by the person, changes by other people, changes by automated programs (bots), generated files and code brought in from outside, records inherited from the repository it was forked from, and so on.`,
        cannotTell: 'It does not tell you whether the code is good or bad.',
        cliNote: `${tepFacts.originClassCount} classes`,
      },
    ],
  },
  work: {
    question: 'Which parts were changed, and how large the changes were',
    observations: [
      {
        plain: 'Parts that were changed',
        site: 'work surface',
        counts: `From the location and type of the changed files, commits are counted in ${tepFacts.surfaceCount} categories: UI, server side, data, infrastructure, tests, docs, automation settings (CI/CD), monitoring, configuration files, generated or external code, and others.`,
        cannotTell:
          "The sorting is mechanical and based on file names, so it does not define a person's job or strengths.",
      },
      {
        plain: 'Size of a single change',
        site: 'change size',
        counts: `The number of lines and files changed in each commit is counted, and the middle value (median) of each is shown. The interquartile range (IQR) shows how far the middle half of the values spread for both measures. If fewer than ${tepFacts.minCount} commits were counted, no median is shown.`,
        cannotTell:
          'It does not tell you how hard the work was or how good it was. It also changes with how the team works, such as whether changes are split up or combined into one.',
      },
    ],
  },
  pace: {
    question: 'At what pace changes were made',
    observations: [
      {
        plain: 'Pace of changes',
        site: 'change rhythm',
        counts: `This counts the days with recorded changes in the last ${tepFacts.rhythmWindowDays} days. It also shows the number of days between changes, as the middle value and the value at the longest tenth, and the share of gaps of ${tepFacts.burstGapDays} days or less and of ${tepFacts.longGapDays} days or more.`,
        cannotTell:
          'It does not tell you working hours, attendance, motivation or whether deadlines were met. Recording a small change every day raises the number of days, and recording changes in batches lowers it.',
      },
    ],
  },
  test: {
    question: 'Whether tests changed together with the code',
    observations: [
      {
        plain: 'Share of changes that also touched tests',
        site: 'test co-change',
        counts:
          'Among commits that changed production code, this is the share that also changed tests. Grift identifies tests, documentation and configuration files by name and path. It treats the remaining files as production code.',
        cannotTell:
          'The rate cannot tell you whether the tests passed or how good the tests or code were. Work focused on documentation or design may have too few production changes to report a rate.',
      },
      {
        plain: 'Test changes made separately from production code',
        site: 'standalone test changes',
        counts: `${standaloneTestDefinition} If you commit features and tests separately, this count can be positive even when test co-change is 0%.`,
        cannotTell:
          'It does not tell you which feature a test is for. Ask the person in the interview.',
      },
      {
        plain: 'How tests are added',
        site: 'verification profile',
        counts:
          'Grift counts the share of all commits that changed tests, including standalone test changes. This uses a different denominator from test co-change. Grift also lists the types of tests (unit, integration, E2E, contract) and the share of fixes and reverts that also changed tests.',
        cannotTell: 'It does not tell you whether the person is suited to a testing (QA) role.',
      },
    ],
  },
  with: {
    question: 'What kind of repository it was, and how the person was involved',
    observations: [
      {
        plain: 'About the repository',
        site: 'repository context',
        counts:
          'This lists what the repository behind the numbers looks like: how many people were involved, the share of changes by the most active person (without the name), the share of merge records, the languages used, how dense the activity was, and so on.',
        cannotTell:
          "It does not tell you an individual's ability or whether a team is better or worse. It is a classification, not a ranking.",
      },
      {
        plain: 'How the person was involved',
        counts:
          "Only when the person's consent is on record, this shows the number of commits that created new files, commits that revised existing files, merge commits, release tags the person added, and so on.",
        cannotTell:
          'It does not define a job title. The CLI checks that consent is on record, not the consent itself.',
      },
    ],
  },
  rework: {
    question: 'When the same file was edited again',
    note: 'A record of tendency. It is not used for pass or fail.',
    observations: [
      {
        plain: 'Changes marked as fixes or reverts',
        site: `fixes within ${tepFacts.reworkWindowDays} days`,
        counts: `The share of commits that changed a file touched within the previous ${tepFacts.reworkWindowDays} days again, with a subject line such as a fix or a revert.`,
        cannotTell:
          'It is not the number of bugs or a measure of quality. It depends on how subject lines are written, so it is not used to compare people or to decide pass or fail.',
      },
      {
        plain: 'Returning to the same file',
        site: 'repeat edits',
        counts: `The share of commits that touched the same production file again within ${tepFacts.reworkWindowDays} days.`,
        cannotTell: 'This cannot tell you why the file changed or how many bugs there were.',
      },
    ],
  },
  age: {
    question: 'How recent the current code is',
    note: 'Shown only when you ask for this measurement.',
    observations: [
      {
        plain: 'Code recency',
        counts: `How long ago the lines that remain in the current code were written, averaged with a weight based on ${tepFacts.survivalTauDays} days. The closer to 1, the more lines were written recently.`,
        cannotTell: `It is not the share of lines that remain after ${tepFacts.survivalTauDays} days, or a measure of code quality. It is a value for the whole repository, not for each person.`,
        cliNote: 'when --survival is added',
      },
    ],
  },
  patterns: {
    question: 'What tendencies appear in how the work was done',
    note: 'Grift labels observations as [Composite observation] for a combination of measures, [Single observation] for one measure, or [Cross-project observation] for several repositories.',
    limit:
      'These do not evaluate ability or role. Read the evidence, confidence level, thresholds and interview topics together. Where applicable, the report includes counts from the past year. Statistical confidence is “low” when fewer than 100 items were counted and “medium” when there were 100 or more. One person may show several tendencies or none.',
    observations: [
      {
        plain: 'Changing an area together with its tests',
        counts: `When changes in an area (UI, server side and so on) number ${patternFacts.areaMin} or more and make up at least ${patternFacts.areaShare}% of the person's changes, and at least ${patternFacts.areaTestShare}% of them also changed tests, it is shown with the name of the area, for example “[Composite observation] Tests changed in the same commit as server-side logic.”`,
        cannotTell: '',
      },
      {
        plain: 'Looking after documents',
        counts: `When there are ${patternFacts.docsMin} or more document-only changes, they make up at least ${patternFacts.docsShare}% of the person's changes, and documents were revised in ${patternFacts.docsMonths} or more months, “[Composite observation] Continuous documentation work” is shown.`,
        cannotTell: '',
      },
      {
        plain: 'Building within a set period',
        counts: `When there are ${patternFacts.sprintMin} or more changes to production code and at least ${patternFacts.sprintShare}% of them fall within the densest ${patternFacts.sprintWindowDays} days, “[Composite observation] Production changes concentrated in a short period” is shown.`,
        cannotTell: '',
      },
      {
        plain: 'Regular upkeep',
        counts: `When there are ${patternFacts.steadyMin} or more changes, the first and last are at least ${patternFacts.steadySpanMonths} months apart, and there were changes in at least ${patternFacts.steadyActiveShare}% of the months in between, “[Composite observation] Long-term, regular maintenance” is shown.`,
        cannotTell: '',
      },
      {
        plain: 'Integrating changes',
        counts: `When there are ${patternFacts.mergeMin} or more merges and they make up at least a third of the person's commits, “[Composite observation] Involvement centered on merging changes” is shown. In repositories where the workflow leaves no merges in git, it is shown as “undetermined.”`,
        cannotTell:
          'Git does not keep what was said in reviews, so ask about how they review in the interview.',
      },
    ],
  },
};

const mustFind = <T>(value: T | undefined, what: string): T => {
  if (value === undefined) throw new Error(`src/i18n/en/tep.ts: missing English for ${what}`);
  return value;
};

const observationGroups: readonly TepObservationGroup[] = tepObservationGroups.map((group) => {
  const text = mustFind(groupTexts[group.id], group.id);
  if (text.observations.length !== group.observations.length) {
    throw new Error(`src/i18n/en/tep.ts: observation count differs in "${group.id}"`);
  }
  return {
    id: group.id,
    question: text.question,
    note: text.note,
    limit: text.limit,
    observations: group.observations.map((item, index) => ({
      ...mustFind(text.observations[index], `${group.id}[${index}]`),
      cli: item.cli,
    })),
  };
});

const comparisonTexts = [
  { site: 'Overlap', meaning: 'The record overlaps with an item or range the role calls for.' },
  {
    site: 'Outside the range',
    meaning:
      'The value in the record is outside the range written for the role. It does not mean a lack of ability.',
  },
  {
    site: 'Zero',
    meaning: 'Within the range that was counted, there were no records for the item.',
  },
  {
    site: 'Not observed',
    meaning:
      'It could not be compared, for example because the record was not handed over or there were too few items.',
  },
  { site: 'Not required', meaning: 'The role does not call for the item.' },
];

const comparisons: readonly TepComparison[] = tepComparisons.map((item, index) => ({
  ...mustFind(comparisonTexts[index], `comparison ${index}`),
  cli: item.cli,
}));

const comparisonSummary =
  'one of five results: overlap, outside the range, zero, not observed or not required';

const reportOpening = {
  body: "grift me summarizes work areas and test counts. When a pattern meets a fixed threshold, you can read the evidence, statistical confidence and topics for interviews or reflection. grift actor explains the pace of changes and how tests were added, with counts and dates. It then lists what the record cannot show and what to ask in the interview. grift project describes how work is done in the role's repository under the same rules, without individual numbers or how each person was involved. grift align adds points to confirm to the comparison between requirements and record. The sentences and points are chosen from the numbers using a published decision table, without AI. They are not included in the data used for verification (JSON), so what grift verify can check is the numbers behind the sentences. ",
  consent:
    'Sentences and points about a person are shown only when there is a record of consent for the ID the person claimed. Otherwise, one sentence explains why they are not shown. Lists that cover several people at once contain no such sentences.',
  alignQuestions:
    'Points to confirm in the interview are added only when there is a record of consent for the ID the person claimed. ',
};

const toolTexts: Record<
  TepAlignmentTool['id'],
  Pick<TepAlignmentTool, 'plain' | 'site' | 'description'>
> = {
  project: {
    plain: 'What the role calls for',
    site: 'role declaration',
    description:
      'The side with the role writes down, item by item, the parts of the work, the types of tests, the pace of changes and so on that it calls for. Items left out are treated as “not required,” not as zero or as a shortfall.',
  },
  align: {
    plain: 'Item-by-item comparison',
    site: 'comparison by axis',
    description: `This sets the role's requirements and the candidate's record side by side, item by item, and shows each as ${comparisonSummary}. It does not calculate a total score, a ranking, a pass or fail, or a recommendation. ${reportOpening.alignQuestions}`,
  },
  team: {
    plain: 'Looking at a team',
    site: 'coverage by team',
    description: `This shows only how many people meet each requirement, never individual numbers. Teams of fewer than ${tepFacts.minTeamSize} are not aggregated, because with ${tepFacts.minTeamSize - 1} people it would be clear who does not meet it.`,
  },
};

const alignmentTools: readonly TepAlignmentTool[] = tepAlignmentTools.map((tool) => ({
  ...tool,
  ...toolTexts[tool.id],
}));

const terms: readonly TepTerm[] = [
  {
    plain: 'Values counted from git history',
    site: 'observed values',
    cli: 'observed value',
  },
  ...observationGroups.flatMap((group) =>
    group.observations.map((item) => ({
      plain: item.plain,
      site: item.site ?? item.plain,
      cli: item.cli,
      cliNote: item.cliNote,
    }))
  ),
  ...alignmentTools.map(({ plain, site, cli, cliNote }) => ({ plain, site, cli, cliNote })),
  {
    plain: 'Topics for an interview or a personal review',
    site: 'points to confirm',
    cli: disclosureTerms.viewpoints.cli,
    cliNote: 'menu option [1]',
  },
  {
    plain: 'Items the person chose to leave out',
    site: 'withheld',
    cli: disclosureTerms.withheld.cli,
  },
  {
    plain: 'Aggregate values volunteered by the person',
    site: 'anonymous statistics',
    cli: disclosureTerms.contribution.cli,
  },
  {
    plain: 'Whether the result matches the person’s experience',
    site: 'optional feedback',
    cli: disclosureTerms.feedback.cli,
  },
  {
    plain: 'What could not be counted',
    site: 'not observed',
    cli: mustFind(tepComparisons[3], 'not observed').cli,
    cliNote: 'with a reason code',
  },
  {
    plain: 'The method for extracting verifiable facts from git history',
    site: 'TEP',
    cli: 'Technical Evidence Pipeline',
  },
];

const { repoCount, failureCount, groups, comparisons: tested, patternStudy } = validationFacts;
const { aMedian, dMedian, aCount, cliffsDelta } = tested.aVsD;
const groupList = `${groups.A.repoCount} with an established testing culture, ${groups.B.repoCount} individual flagship projects, ${groups.C.repoCount} that relied heavily on AI, and ${groups.D.repoCount} without tests, such as templates`;
const medians = `The median test co-change was ${formatValidationPercentage(aMedian)} in the group with an established testing culture and ${formatValidationPercentage(dMedian)} in the group of templates and similar.`;
const languages = Object.entries(patternStudy.languages)
  .map(([language, count]) => `${language} ${count}`)
  .join(', ');
const patternText = `The thresholds for tendencies were set by measuring ${patternStudy.personRepoCount} person-repository pairs, each with 20 or more commits by the person, in ${patternStudy.repoCount} public open-source projects (${languages}). We also confirmed that every tendency appears in no more than half of them.`;
const auditText =
  'These are our own internal measurements and have not been audited by a third party.';

const validationText = {
  card: `We ran Grift on ${repoCount} public repositories of different kinds (${groupList}), and ${failureCount} failed to process. We could calculate test co-change for ${validationFacts.testCochangeCount} repositories. ${medians} Comparing ${aCount} repositories from each group for which a rate could be calculated, we could tell the two groups apart. The difference from the group that relied heavily on AI did not reach the threshold, and we publish that result as it is. ${patternText} ${auditText}`,
  faq: `We validated the metrics on ${repoCount} public repositories and publish on GitHub both the comparisons that could be told apart and those that could not yet. The breakdown is ${groupList}, and ${failureCount} failed to process. We could calculate test co-change for ${validationFacts.testCochangeCount} repositories. ${medians} Comparing ${aCount} repositories from each group for which a rate could be calculated, the size of the difference (Cliff's δ) was ${cliffsDelta.toFixed(2)}, and we could tell them apart. The ${tested.aVsC.cCount} repositories that relied heavily on AI had a median of ${formatValidationPercentage(tested.aVsC.cMedian)}. Their difference from the established testing group (δ = ${tested.aVsC.cliffsDelta}) fell short of our pre-set threshold. Test co-change alone cannot distinguish those groups. ${patternText} ${auditText}`,
};

export const tepEn = {
  observationGroups,
  comparisons,
  comparisonSummary,
  reportOpening,
  alignmentTools,
  terms,
  label: (item: { plain: string; site?: string }): string =>
    item.site && item.site.toLowerCase() !== item.plain.toLowerCase()
      ? `${item.plain} (${item.site})`
      : item.plain,
  validationText,
};
