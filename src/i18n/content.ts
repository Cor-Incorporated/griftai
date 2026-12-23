/**
 * 言語ごとのサイトの事実（config/ の値と、その英語）。
 * 部品とページは、文を含む値を config から直接読まず、ここから今の言語の値を読む。
 */
import { company, founder } from '@/config/author';
import { griftCliDeck } from '@/config/documents';
import { navigation } from '@/config/navigation';
import { author, description, griftArticles, griftCli } from '@/config/site';
import {
  tepAlignmentTools,
  tepComparisonSummary,
  tepComparisons,
  tepLabel,
  tepObservationGroups,
  tepReportOpening,
  tepTerms,
  validationText,
  type TepAlignmentTool,
} from '@/config/tep';
import {
  author as authorEn,
  companyEn,
  deckEn,
  description as descriptionEn,
  founderEn,
  griftArticlesEn,
  griftCliEn,
} from './en/site';
import { navigationEn } from './en/navigation';
import { tepEn } from './en/tep';
import type { Locale } from './index';

const ja = {
  description,
  author,
  navigation,
  griftCli: griftCli as { [K in keyof typeof griftCli]: string },
  griftArticles: griftArticles as readonly {
    platform: string;
    url: string;
    title: string;
    author: string;
  }[],
  deck: griftCliDeck as {
    legacyHref: string;
    title: string;
    format: string;
    pages: number;
    sizeLabel: string;
    preparedOn: string;
    note: string;
    contents: readonly string[];
  },
  founder: founder as {
    [K in keyof typeof founder]: (typeof founder)[K] extends string ? string : (typeof founder)[K];
  },
  company: company as { [K in keyof typeof company]: string },
  tep: {
    observationGroups: tepObservationGroups,
    comparisons: tepComparisons,
    comparisonSummary: tepComparisonSummary,
    reportOpening: tepReportOpening as { [K in keyof typeof tepReportOpening]: string },
    alignmentTools: tepAlignmentTools,
    terms: tepTerms,
    label: tepLabel,
    validationText: { card: validationText.card as string, faq: validationText.faq as string },
  },
};

const en: typeof ja = {
  description: descriptionEn,
  author: authorEn,
  navigation: navigationEn,
  griftCli: griftCliEn,
  griftArticles: griftArticlesEn,
  deck: deckEn,
  founder: founderEn,
  company: companyEn,
  tep: tepEn,
};

export type SiteContent = typeof ja;

export const siteContent = (locale: Locale): SiteContent => (locale === 'en' ? en : ja);

/** id で道具を引く（並び順に頼らない） */
export const alignmentTool = (
  content: SiteContent,
  id: TepAlignmentTool['id']
): TepAlignmentTool => {
  const tool = content.tep.alignmentTools.find((item) => item.id === id);
  if (!tool) throw new Error(`alignmentTools has no item with id "${id}"`);
  return tool;
};
