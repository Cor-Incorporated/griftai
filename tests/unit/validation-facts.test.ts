import { describe, expect, it } from 'vitest';
import { formatValidationPercentage, validationFacts, validationText } from '../../src/config/tep';

describe('validationFacts', () => {
  it('accounts for every repository in groups A through D', () => {
    const { A, B, C, D } = validationFacts.groups;
    const groupTotal = A.repoCount + B.repoCount + C.repoCount + D.repoCount;
    expect(
      groupTotal,
      `Expected ${validationFacts.repoCount} repositories in total, found ${groupTotal} across groups A through D`
    ).toBe(validationFacts.repoCount);
  });

  it('sums the two measurement rounds to the group counts, the total and the failure count', () => {
    const { groups, rounds, repoCount, failureCount } = validationFacts;
    const initial: Record<string, number> = rounds.initial.groupCounts;
    const additional: Record<string, number> = rounds.additional.groupCounts;
    for (const name of ['A', 'B', 'C', 'D'] as const) {
      const sum = (initial[name] ?? 0) + (additional[name] ?? 0);
      expect(
        sum,
        `Expected group ${name} to be ${groups[name].repoCount} (rounds.initial + rounds.additional), found ${sum}`
      ).toBe(groups[name].repoCount);
    }
    const roundTotal = rounds.initial.repoCount + rounds.additional.repoCount;
    expect(
      roundTotal,
      `Expected ${repoCount} repositories across both rounds, found ${roundTotal}`
    ).toBe(repoCount);
    const roundFailures = rounds.initial.failureCount + rounds.additional.failureCount;
    expect(
      roundFailures,
      `Expected ${failureCount} failures across both rounds, found ${roundFailures}`
    ).toBe(failureCount);
  });

  it('records zero failures', () => {
    const { failureCount } = validationFacts;
    expect(failureCount, `Expected 0 failures, found ${failureCount}`).toBe(0);
  });

  it('accounts for every pattern study repository by language', () => {
    const { repoCount, languages } = validationFacts.patternStudy;
    const languageTotal = Object.values(languages).reduce((total, count) => total + count, 0);
    expect(
      languageTotal,
      `Expected ${repoCount} pattern study repositories, found ${languageTotal} across languages`
    ).toBe(repoCount);
  });

  it('records the same sample count for groups A and D in the comparison', () => {
    const { aCount, dCount } = validationFacts.comparisons.aVsD;
    expect(aCount, `Expected group A to match group D's count of ${dCount}, found ${aCount}`).toBe(
      dCount
    );
  });

  it('formats the reported comparison figures', () => {
    const { aMedian, dMedian, cliffsDelta } = validationFacts.comparisons.aVsD;
    const aPercentage = formatValidationPercentage(aMedian);
    const dPercentage = formatValidationPercentage(dMedian);
    const effectSize = cliffsDelta.toFixed(2);
    expect(aPercentage, `Expected 23.8% for group A, found ${aPercentage}`).toBe('23.8%');
    expect(dPercentage, `Expected 7.2% for group D, found ${dPercentage}`).toBe('7.2%');
    expect(effectSize, `Expected 0.92 for Cliff's delta, found ${effectSize}`).toBe('0.92');
  });
});

describe('validationText', () => {
  it.each(['card', 'faq', 'llms'] as const)('includes the reported figures in %s', (surface) => {
    const content = validationText[surface];
    const figures = content.match(/\d+(?:\.\d+)?%?/g) ?? [];
    const expected = ['117', '22', '15', '44', '36', '23.8%', '7.2%', '18', '29', '238'];
    if (surface !== 'card') expected.push('0.92');

    const message = `Expected ${expected.join(', ')} in ${surface}, found ${figures.join(', ')}`;
    expect(figures, message).toEqual(expect.arrayContaining(expected));

    if (surface === 'card') {
      expect(content, `Expected no Cliff's delta in the card, found ${content}`).not.toContain(
        '0.92'
      );
    }
  });

  // 「目安を決めた」と「半分以下だと確かめた」は、別の文にする（1 文に詰めない）。
  it.each([
    ['card', '測って決めました。あわせて、どの傾向も半分以下にしか出ないことを確かめました。'],
    ['faq', '測って決めました。あわせて、どの傾向も半分以下にしか出ないことを確かめました。'],
    ['llms', '測って決めた。あわせて、どの傾向も半分以下にしか出ないことを確かめた。'],
  ] as const)('splits the pattern study into two sentences in %s', (surface, expected) => {
    const content = validationText[surface];
    expect(content, `Expected "${expected}" in ${surface}, found ${content}`).toContain(expected);
  });

  // 結果は括弧に入れず、「でした。」で言い切ってから、比べ方を書く。
  it('states the medians before how they were compared in the card', () => {
    const content = validationText.card;
    expect(
      content,
      `Expected the card to avoid "）と、区別できました", found ${content}`
    ).not.toContain('）と、区別できました');
    expect(content).toContain('でした。率を出せる18件ずつで比べて、区別できました。');
  });
});
