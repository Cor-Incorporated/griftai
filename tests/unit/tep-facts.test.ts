import { describe, expect, it } from 'vitest';
import { siteContent } from '../../src/i18n/content';
import { faqCopy, tepCopy } from '../../src/i18n/copy';
import { griftCli } from '../../src/config/site';
import { tepFacts, tepFactsConfirmedWith } from '../../src/config/tep';

// tepFacts の数は grift-cli のコードから写したもの。サイトが掲載する版（griftCli.version）を上げたのに
// tepFacts を確かめ直していない状態を、両方の値を挙げて落とす（宣言と実体の二重管理を機械的に結ぶ）。
describe('tepFacts', () => {
  it('サイトが掲載する Grift CLI の版で確かめてある', () => {
    expect(
      tepFactsConfirmedWith,
      `tepFacts は grift-cli ${tepFactsConfirmedWith} で確かめたままだが、site.ts の griftCli.version は ${griftCli.version}。` +
        '新しい版のコードで tepFacts の数を確かめ直してから tepFactsConfirmedWith を上げる。'
    ).toBe(griftCli.version);
  });

  it('件数の例は架空の値だけを持ち、実在のリポジトリ名を持たない', () => {
    const example = tepFacts.cochangeExample;
    expect(Object.keys(example).sort()).toEqual(['denominator', 'numerator', 'ratio']);
    expect(example.numerator).toBeLessThan(example.denominator);
    expect(Number(example.ratio)).toBeCloseTo(example.numerator / example.denominator, 4);
  });
});

// v1.1.2 の paths.py と timeline.py による。変更ファイルがテストと文書・設定だけでも
// 単独テスト変更に含む。トップの架空例は実際にテストファイルだけを変えた記録なので対象外。
describe.each(['ja', 'en'] as const)('テスト併修率と単独テスト変更の説明 (%s)', (locale) => {
  const tep = siteContent(locale).tep;
  const test = tep.observationGroups.find((group) => group.id === 'test');
  const faq = faqCopy(locale).faqSections.flatMap((s) => s.faqs.map((f) => f.answer));
  const ja = locale === 'ja';

  it('文書や設定も一緒に変えた場合を含め、用語表とFAQでも同じ定義を使う', () => {
    const standalone = test?.observations.find((item) => item.cli === 'test_only');
    const term = tep.terms.find((item) => item.cli === 'test_only');
    expect(term?.plain).toMatch(ja ? /本番コードと別に/ : /separately from production code/);
    expect(term?.plain).toBe(standalone?.plain);
    const definition = ja
      ? /本番コードを変えずにテスト.*文書や設定/
      : /tests without changing production code.*documentation or configuration/;
    expect(standalone?.counts).toMatch(definition);
    expect(faq.some((answer) => definition.test(answer))).toBe(true);
    expect(test?.observations.find((item) => item.cli === 'test co-change')?.counts).toMatch(
      ja ? /テスト・文書・設定/ : /tests, documentation and configuration/
    );
  });

  it('率を表示する条件を要約の本番コード変更件数に限定している', () => {
    const rule = tepCopy(locale).rules.find(({ body }) =>
      body.includes(ja ? 'テスト併修率' : 'test co-change rate')
    );
    const threshold = ja
      ? `本番コードを変えたコミットが${tepFacts.minCount}件未満`
      : `fewer than ${tepFacts.minCount} commits changed production code`;
    expect(rule?.body).toContain(threshold);
    expect(faq.some((answer) => answer.includes(threshold) && answer.includes('grift me'))).toBe(
      true
    );
  });
});
