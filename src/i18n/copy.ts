/**
 * ページの文の辞書を、言語で選ぶ。英語の型は日本語の辞書から取るので、キーが片方にしか無いと型検査で落ちる。
 */
import { common as commonEn } from './en/common';
import { contactPage as contactEn } from './en/contact';
import { faq as faqEn } from './en/faq';
import { home as homeEn } from './en/home';
import { materialsPage as materialsEn } from './en/materials';
import { pricing as pricingEn } from './en/pricing';
import { storyPage as storyEn } from './en/story';
import { tepPage as tepEn } from './en/tep-page';
import { common as commonJa } from './ja/common';
import { contactPage as contactJa } from './ja/contact';
import { faq as faqJa } from './ja/faq';
import { home as homeJa } from './ja/home';
import { materialsPage as materialsJa } from './ja/materials';
import { pricing as pricingJa } from './ja/pricing';
import { storyPage as storyJa } from './ja/story';
import { tepPage as tepJa } from './ja/tep-page';
import type { Locale } from './index';

const pick =
  <T>(ja: T, en: NoInfer<T>) =>
  (locale: Locale): T =>
    locale === 'en' ? en : ja;

export const commonCopy = pick(commonJa, commonEn);
export const homeCopy = pick(homeJa, homeEn);
export const tepCopy = pick(tepJa, tepEn);
export const pricingCopy = pick(pricingJa, pricingEn);
export const faqCopy = pick(faqJa, faqEn);
export const contactCopy = pick(contactJa, contactEn);
export const materialsCopy = pick(materialsJa, materialsEn);
export const storyCopy = pick(storyJa, storyEn);
